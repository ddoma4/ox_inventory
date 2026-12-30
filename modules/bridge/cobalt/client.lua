lib.load('modules.bridge.qb.client')

local Items = require 'modules.items.client'
local currentWeapon

-- Loaded when it is needed, because the bridge is loaded before the rest of the inventory.
---@param name string
local function getItemCount(name) return require 'modules.inventory.client'.GetItemCount(name) end

AddEventHandler('ox_inventory:currentWeapon', function(weapon) currentWeapon = weapon end)

-- What Cobalt's own scripts ask cobalt_inventory for.
local compatibility = {
	HasItem = function(name, amount) return getItemCount(name) >= (amount or 1) end,
	GetItemCount = getItemCount,
	GetSharedItems = function() return Items end,
	GetItemDef = function(name) return Items[name] end,
	GetCurrentWeapon = function() return currentWeapon end,
}

for name, func in pairs(compatibility) do
	AddEventHandler('__cfx_export_cobalt_inventory_' .. name, function(setCallback) setCallback(func) end)
end
