if not GetConvarBool('inventory:actiontext', true) then return end

local Inventory = require 'modules.inventory.server'

---Tells nearby players what kind of inventory someone is using, never whose or which one.
---@param playerId number
---@param action string?
local function setAction(playerId, action)
	Player(playerId).state:set('inventoryAction', action, true)
end

AddEventHandler('ox_inventory:openedInventory', function(playerId, inventoryId)
	-- Shops are only assigned to the player right after this event.
	SetTimeout(0, function()
		local playerInv = Inventory(playerId)

		if not playerInv or not playerInv.open then return end

		local right = inventoryId and Inventory(inventoryId)
		local action = right and (right.player and 'otherplayer' or right.type) or playerInv.currentShop and 'shop' or 'player'

		setAction(playerId, action)
	end)
end)

AddEventHandler('ox_inventory:closedInventory', function(playerId)
	setAction(playerId, nil)
end)

-- State outlives this resource, so nobody should keep a text after it stops.
AddEventHandler('onResourceStop', function(resource)
	if resource ~= shared.resource then return end

	for _, playerId in ipairs(GetPlayers()) do setAction(tonumber(playerId) --[[@as number]], nil) end
end)
