-- The server cannot tell when a player has finished joining, nor when their copy of this resource was restarted.
CreateThread(function()
	while not NetworkIsPlayerActive(cache.playerId) do Wait(100) end

	TriggerServerEvent('ox_inventory:standalone:playerReady')
end)
