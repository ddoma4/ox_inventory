lib.load('modules.bridge.qb.server')

-- What Cobalt's own scripts ask cobalt_inventory for.

local Inventory = require 'modules.inventory.server'
local Items = require 'modules.items.server'
local core = exports.cobalt_core

if GetResourceState('cobalt_inventory') == 'missing' then
	lib.print.warn("remove the dashes before provide 'cobalt_inventory' in fxmanifest.lua, or Cobalt scripts that need it will not start")
end

---cobalt_inventory finds items by an id. Here that is their slot.
---@param item SlotWithItem?
local function toCobaltItem(item)
	if not item then return end

	item = table.clone(item)
	item.id = tostring(item.slot)
	item.amount = item.count
	item.x, item.y = (item.slot - 1) % 5, (item.slot - 1) // 5

	return item
end

---@param inv table | string | number
local function getInventory(inv) return Inventory(tonumber(inv) or inv) end

---@param target number | string server id or citizenid
---@return number?
local function getSource(target)
	if tonumber(target) and Inventory(tonumber(target)) then return tonumber(target) end

	for _, id in pairs(core:GetPlayers()) do
		local inv = Inventory(id)
		if inv and inv.owner == target then return id end
	end
end

local cobalt = {}

function cobalt.AddItem(source, name, amount, metadata, invName, _, ignoreWeight)
	local inv = getInventory(invName or source)
	if not inv then return false end
	if not ignoreWeight and not Inventory.CanCarryItem(inv, name, amount or 1, metadata) then return false end

	local success = Inventory.AddItem(inv, name, amount or 1, metadata)
	return success == true
end

function cobalt.RemoveItem(source, name, amount, invName)
	local success = Inventory.RemoveItem(invName and getInventory(invName) or source, name, amount or 1)
	return success == true
end

function cobalt.GetItemCount(source, name, invName) return Inventory.GetItemCount(getInventory(invName or source), name) or 0 end

function cobalt.HasItem(source, name, amount, invName) return cobalt.GetItemCount(source, name, invName) >= (amount or 1) end

function cobalt.CanCarry(source, name, amount, invName)
	return Inventory.CanCarryItem(getInventory(invName or source), name, amount or 1) == true
end

function cobalt.GetItemByName(source, name, invName)
	return toCobaltItem(Inventory.GetSlotWithItem(getInventory(invName or source), name))
end

function cobalt.GetPlayerItems(source)
	local inv = getInventory(source)
	local items = {}

	for _, item in pairs(inv and inv.items or {}) do items[#items + 1] = toCobaltItem(item) end

	return items
end

function cobalt.FindItems(key, needle)
	local found = {}
	needle = tostring(needle):lower()

	for _, id in pairs(core:GetPlayers()) do
		for _, item in ipairs(cobalt.GetPlayerItems(id)) do
			local value = item.metadata and item.metadata[key]

			if value and tostring(value):lower():find(needle, 1, true) then found[#found + 1] = { source = id, item = item } end
		end
	end

	return found
end

function cobalt.GetPlayerInvName(source)
	local inv = getInventory(source)
	return inv and tostring(inv.id) or nil
end

function cobalt.SetFullMetadata(invName, itemId, metadata)
	local inv = getInventory(invName)
	local slot = tonumber(itemId)
	if not inv or not slot or not inv.items[slot] then return false end

	Inventory.SetMetadata(inv, slot, metadata or {})

	return true
end

function cobalt.SetItemMetadata(invName, itemId, key, value)
	local inv = getInventory(invName)
	local item = inv and inv.items[tonumber(itemId)]
	if not item then return false end

	local metadata = table.clone(item.metadata)
	metadata[key] = value

	return cobalt.SetFullMetadata(invName, itemId, metadata)
end

function cobalt.ClearInventory(target, invName)
	if invName then
		Inventory.Clear(getInventory(invName))
		return true
	end

	local source = getSource(target)

	if source then
		Inventory.Clear(source)
		return true
	end

	return type(target) == 'string' and MySQL.update.await('UPDATE players SET inventory = NULL WHERE citizenid = ?', { target }) > 0
end

function cobalt.GetSharedItems() return Items() end

function cobalt.GetItemDef(name) return Items(name) end

function cobalt.GetCurrentWeapon(source) return toCobaltItem(Inventory.GetCurrentWeapon(source)) end

function cobalt.SearchPlayer(officer, target) return server.forceOpenInventory(officer, 'player', target) ~= nil end

function cobalt.OpenPlayerInventory(source, target) return server.forceOpenInventory(source, 'player', target) ~= nil end

function cobalt.RegisterStash(id, stash)
	exports[shared.resource]:RegisterStash(id, stash.label, stash.slots, stash.maxWeight, stash.owner, stash.groups, stash.coords)
	return true
end

function cobalt.OpenStash(source, id, owner)
	local invName = server.forceOpenInventory(source, 'stash', { id = id, owner = owner })
	return invName ~= nil, invName
end

-- There is one place per character for what was taken, so the id is that of the character.
function cobalt.Confiscate(source)
	local inv = getInventory(source)
	if not inv then return end

	Inventory.Confiscate(source)

	return inv.owner
end

function cobalt.Restore(citizenid)
	local source = getSource(citizenid)
	if not source then return false end

	Inventory.Return(source)

	return true
end

-- ox_inventory does these in its own way.
for _, name in ipairs({ 'SetWeaponAmmo', 'OpenTrunk', 'RegisterShop', 'OpenShop', 'GetShopLocations' }) do
	cobalt[name] = function()
		lib.print.warn(("'%s' of cobalt_inventory is not supported by ox_inventory"):format(name))
		return false
	end
end

for name, func in pairs(cobalt) do
	AddEventHandler('__cfx_export_cobalt_inventory_' .. name, function(setCallback) setCallback(func) end)
end
