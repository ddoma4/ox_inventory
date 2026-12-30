-- Used for Cobalt too, which has the same events under its own name.
local prefix = shared.framework == 'cobalt' and 'cobalt_core' or 'QBCore'

local Weapon = require 'modules.weapon.client'

---@type { groups: table<string, number>, dead: boolean, cuffed: boolean }?
local latest

RegisterNetEvent(prefix .. ':Client:OnPlayerUnload', function()
	latest = nil
	client.onLogout()
end)

---@param cuffed boolean
local function setCuffed(cuffed)
	if cuffed == (PlayerData.cuffed or false) then return end

	PlayerData.cuffed = cuffed
	LocalPlayer.state:set('invBusy', cuffed, false)

	if cuffed then Weapon.Disarm() end
end

-- The server works out what the inventory has to know, so the client does not depend on how the framework stores it.
RegisterNetEvent('ox_inventory:setPlayerState', function(state)
	if source == '' then return end

	latest = state

	while latest == state and not PlayerData.loaded do Wait(100) end

	-- A newer state arrived, or the player went back to the character selection.
	if latest ~= state then return end

	client.setPlayerData('groups', state.groups)

	if state.dead ~= (PlayerData.dead or false) then client.setPlayerData('dead', state.dead) end

	setCuffed(state.cuffed)
end)

if shared.framework == 'cobalt' then return end

AddStateBagChangeHandler('inv_busy', ('player:%s'):format(cache.serverId), function(_, _, value)
	LocalPlayer.state:set('invBusy', value, false)
end)

-- Loaded when it is needed, because the bridge is loaded before the rest of the inventory.
---@param name string
local function getItemCount(name) return require 'modules.inventory.client'.GetItemCount(name) end

AddEventHandler('__cfx_export_qb-inventory_HasItem', function(setCallback)
	setCallback(function(items, amount)
		if type(items) ~= 'table' then return getItemCount(items) >= (amount or 1) end

		for key, value in pairs(items) do
			local isList = type(key) == 'number'

			if getItemCount(isList and value or key) < (isList and amount or not isList and value or 1) then return false end
		end

		return true
	end)
end)
