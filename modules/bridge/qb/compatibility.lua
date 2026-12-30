-- Lets scripts for qb-inventory work with ox_inventory.

local Inventory = require 'modules.inventory.server'

---@param QBCore table
---@param getUseCallback fun(itemName: string): function?
---@param toQbItem fun(item: SlotWithItem?): table?
---@param toQbItems fun(items: table<number, SlotWithItem>?): table
---@return fun(source: number) setPlayerMethods
return function(QBCore, getUseCallback, toQbItem, toQbItems)
	if GetResourceState('qb-inventory') == 'missing' then
		lib.print.warn("remove the dashes before provide 'qb-inventory' in fxmanifest.lua, or QBCore.Functions.HasItem will not work")
	end

	local qb = {}

	---@param inv any
	---@param item string
	---@param amount? number
	---@param slot? number | false
	---@param info? table
	function qb.AddItem(inv, item, amount, slot, info)
		local success = Inventory.AddItem(inv, item, tonumber(amount) or 1, info, tonumber(slot))
		return success == true
	end

	function qb.RemoveItem(inv, item, amount, slot)
		local success = Inventory.RemoveItem(inv, item, tonumber(amount) or 1, nil, tonumber(slot))
		return success == true
	end

	---@param items string | string[] | table<string, number>
	function qb.HasItem(inv, items, amount)
		if type(items) ~= 'table' then return Inventory.GetItemCount(inv, items) >= (amount or 1) end

		for key, value in pairs(items) do
			local isList = type(key) == 'number'
			local required = isList and (amount or 1) or tonumber(value) or 1

			if Inventory.GetItemCount(inv, isList and value or key) < required then return false end
		end

		return true
	end

	function qb.GetItemCount(inv, items)
		local count = 0

		for _, name in pairs(type(items) == 'table' and items or { items }) do count += Inventory.GetItemCount(inv, name) end

		return count
	end

	function qb.GetItemBySlot(inv, slot) return toQbItem(Inventory.GetSlot(inv, tonumber(slot))) end

	function qb.GetItemByName(inv, name) return toQbItem(Inventory.GetSlotWithItem(inv, name)) end

	function qb.GetItemsByName(inv, name) return toQbItems(Inventory.GetSlotsWithItem(inv, name)) end

	function qb.CanAddItem(inv, name, amount) return Inventory.CanCarryItem(inv, name, tonumber(amount) or 1) == true end

	function qb.GetFreeWeight(inv)
		inv = Inventory(inv)
		return inv and inv.maxWeight - inv.weight or 0
	end

	function qb.GetSlots(inv)
		inv = Inventory(inv)
		if not inv then return 0, 0 end

		local used = 0
		for _ in pairs(inv.items) do used += 1 end

		return used, inv.slots - used
	end

	function qb.ClearInventory(inv, keep) Inventory.Clear(inv, keep) end

	function qb.SetItemData(inv, name, key, value, slot)
		local item = slot and Inventory.GetSlot(inv, tonumber(slot)) or Inventory.GetSlotWithItem(inv, name)
		if not item then return false end

		local metadata = table.clone(item.metadata)
		metadata[key] = value
		Inventory.SetMetadata(inv, item.slot, metadata)

		return true
	end

	function qb.UseItem(name, source, item)
		local callback = getUseCallback(name)
		if callback then callback(source, item) end
	end

	-- Players are loaded when qb-core says that they are, which is a moment later.
	function qb.LoadInventory() return {} end

	function qb.SaveInventory(source, offline)
		local inv = not offline and Inventory(source)
		if inv then Inventory.Save(inv) end
	end

	function qb.CloseInventory(source, id)
		local inv = Inventory(source)
		if inv and inv.open and (not id or tostring(id) == tostring(inv.open)) then inv:closeInventory() end
	end

	function qb.OpenInventory(source, id, data)
		if not id then return end

		data = data or {}

		if not Inventory(id) then
			exports[shared.resource]:RegisterStash(id, data.label or id, data.slots or 50, data.maxweight or 100000)
		end

		server.forceOpenInventory(source, 'stash', id)
	end

	function qb.OpenInventoryById(source, target) server.forceOpenInventory(source, 'player', tonumber(target)) end

	-- ox_inventory does these in its own way.
	for _, name in ipairs({ 'SetInventory', 'CreateShop', 'OpenShop', 'AddHook', 'RemoveHook', 'AddListener', 'RemoveListener' }) do
		qb[name] = function() error(("'%s' of qb-inventory is not supported by ox_inventory"):format(name), 0) end
	end

	for name, func in pairs(qb) do
		AddEventHandler('__cfx_export_qb-inventory_' .. name, function(setCallback) setCallback(func) end)
	end

	local methods = { 'AddItem', 'RemoveItem', 'HasItem', 'GetItemBySlot', 'GetItemByName', 'GetItemsByName', 'ClearInventory', 'SetInventory' }

	return function(source)
		for i = 1, #methods do
			local name = methods[i]
			QBCore.Functions.AddPlayerMethod(source, name, function(...) return qb[name](source, ...) end)
		end
	end
end
