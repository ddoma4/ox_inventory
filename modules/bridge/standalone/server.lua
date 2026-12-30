-- For servers without a framework. Players are recognised by their Rockstar licence and have one inventory each.
-- There are no groups, licences or owned vehicles, and money is an ordinary item.

local Inventory = require 'modules.inventory.server'
local db = require 'modules.mysql.server'

local databaseReady = false

MySQL.ready(function()
	MySQL.query.await([[CREATE TABLE IF NOT EXISTS `ox_inventory_players` (
		`identifier` varchar(60) NOT NULL,
		`inventory` longtext DEFAULT NULL,
		`lastupdated` timestamp NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
		PRIMARY KEY (`identifier`)
	)]])

	db.setup({
		user = { table = 'ox_inventory_players', col = 'identifier' },
	})

	databaseReady = true
end)

---Players whose inventory is being loaded.
---@type table<number, true>
local loading = {}

---@param playerId number
local function isConnected(playerId)
	return GetPlayerEndpoint(playerId) ~= nil
end

---@param playerId number
local function loadPlayer(playerId)
	-- Not every player has a `license2`, so using it could give someone a second, empty inventory.
	local identifier = GetPlayerIdentifierByType(playerId, 'license')

	if not identifier then
		return lib.print.error(('player %s has no Rockstar licence, so their inventory cannot be loaded'):format(playerId))
	end

	while not databaseReady or not shared.ready or GetPlayerPed(playerId) == 0 do
		if not isConnected(playerId) then return end
		Wait(100)
	end

	-- Saving only updates rows, so a new player needs one first.
	MySQL.prepare.await('INSERT IGNORE INTO `ox_inventory_players` (`identifier`) VALUES (?)', { identifier })

	local items = db.loadPlayer(identifier) or {}

	if not isConnected(playerId) then return end

	server.setPlayerInventory({
		source = playerId,
		identifier = identifier,
		name = GetPlayerName(playerId),
		groups = {},
	}, items)

	-- They may have left while a previous session was still being saved.
	if not isConnected(playerId) then server.playerDropped(playerId) end
end

RegisterNetEvent('ox_inventory:standalone:playerReady', function()
	local playerId = source

	if loading[playerId] or Inventory(playerId) then return end

	loading[playerId] = true

	local ok, err = pcall(loadPlayer, playerId)

	loading[playerId] = nil

	if not ok then lib.print.error(('could not load the inventory of player %s: %s'):format(playerId, err)) end
end)
