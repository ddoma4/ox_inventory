-- QBCore, and Cobalt: it stores its players in the same way.

local Inventory = require 'modules.inventory.server'
local Items = require 'modules.items.server'
local db = require 'modules.mysql.server'
local convertItems = require 'modules.bridge.qb.convert'

local isCobalt = shared.framework == 'cobalt'
local coreName = isCobalt and 'cobalt_core' or 'qb-core'
local prefix = isCobalt and 'cobalt_core' or 'QBCore'

if GetResourceState(coreName) ~= 'started' then
	error(("inventory:framework is '%s', but %s has not started. Start it before ox_inventory"):format(shared.framework, coreName))
end

local QBCore = not isCobalt and exports['qb-core']:GetCoreObject() or nil

---@param source number
local function getPlayer(source)
	if QBCore then return QBCore.Functions.GetPlayer(source) end

	return exports.cobalt_core:GetPlayer(source)
end

---The name of a money type in the framework.
---@param item string
local function toAccount(item) return item == 'money' and 'cash' or item end

---How much of each money item a player had when it was last compared with the framework, once they are loaded.
---@type table<number, table<string, number>>
local moneyItems = {}

---Players who are being loaded.
---@type table<number, true>
local loading = {}

---What was last sent to each player.
---@type table<number, string>
local sentStates = {}

---@param data table PlayerData
---@return table<string, number>
local function getGroups(data)
	local groups = {}

	for _, group in pairs({ data.job or false, data.gang or false }) do
		if group and group.name and group.name ~= 'none' then
			local grade = group.grade
			groups[group.name] = tonumber(type(grade) == 'table' and grade.level or grade) or 0
		end
	end

	return groups
end

---Passes on changes in jobs, gangs, death and handcuffs.
---@param data table PlayerData
local function updateState(data)
	local inventory = data and data.source and Inventory(data.source)

	if not inventory or not inventory.player then return end

	local metadata = data.metadata or {}
	local state = {
		groups = getGroups(data),
		dead = metadata.isdead == true or metadata.inlaststand == true,
		cuffed = metadata.ishandcuffed == true,
	}

	inventory.player.groups = state.groups

	local encoded = json.encode(state, { sort_keys = true })
	if sentStates[data.source] == encoded then return end

	sentStates[data.source] = encoded
	TriggerClientEvent('ox_inventory:setPlayerState', data.source, state)
end

---Sets the money items to the balances of the framework.
---@param player table
local function updateMoney(player)
	local source = player.PlayerData.source
	local counts = moneyItems[source]

	for item in pairs(server.accounts) do
		local balance = player.PlayerData.money[toAccount(item)]

		if balance then
			balance = math.max(0, math.floor(balance))
			-- Set first, so that syncInventory does not see this as something the player did.
			counts[item] = balance
			Inventory.SetItem(source, item, balance)
			-- It does not fit if every slot is taken.
			counts[item] = Inventory.GetItemCount(source, item)
		end
	end
end

---@param source number
local function unloadPlayer(source)
	moneyItems[source] = nil
	sentStates[source] = nil
	server.playerDropped(source)
end

-- Inventories of qb-inventory and cobalt_inventory are kept as they were, in case someone wants to go back.
MySQL.ready(function()
	MySQL.query([[CREATE TABLE IF NOT EXISTS `ox_inventory_backup` (
		`citizenid` varchar(60) NOT NULL,
		`inventory` longtext NOT NULL,
		`created` timestamp NOT NULL DEFAULT current_timestamp(),
		PRIMARY KEY (`citizenid`)
	)]])
end)

---@param citizenid string
---@param name string
local function loadItems(citizenid, name)
	local items = db.loadPlayer(citizenid)
	local converted = convertItems(items, name)

	if not converted then return items or {} end

	MySQL.prepare.await('INSERT IGNORE INTO `ox_inventory_backup` (`citizenid`, `inventory`) VALUES (?, ?)', { citizenid, json.encode(items) })

	return converted
end

local setPlayerMethods

---@param player table
local function setupPlayer(player)
	local data = table.clone(player.PlayerData)
	local source = data.source

	if loading[source] or Inventory(source) then return end

	loading[source] = true
	data.identifier = data.citizenid
	data.name = ('%s %s'):format(data.charinfo.firstname, data.charinfo.lastname)

	local ok, err = pcall(function() server.setPlayerInventory(data, loadItems(data.citizenid, data.name)) end)

	loading[source] = nil

	if not ok then return lib.print.error(('could not load the inventory of player %s: %s'):format(source, err)) end

	-- Loading takes a moment, and a lot can change in it.
	player = getPlayer(source)

	if not player or player.PlayerData.citizenid ~= data.citizenid then return unloadPlayer(source) end

	moneyItems[source] = {}
	updateMoney(player)

	sentStates[source] = nil
	updateState(player.PlayerData)

	if setPlayerMethods then setPlayerMethods(source) end
end

AddEventHandler(prefix .. ':Server:PlayerLoaded', setupPlayer)
AddEventHandler(prefix .. ':Server:OnPlayerUnload', unloadPlayer)
AddEventHandler(prefix .. ':Player:SetPlayerData', updateState)

AddEventHandler('playerDropped', function()
	moneyItems[source] = nil
	sentStates[source] = nil
end)

AddEventHandler('QBCore:Server:OnPlayerUpdated', function(source, key)
	if isCobalt or key ~= 'job' and key ~= 'gang' and key ~= 'metadata' then return end

	local player = getPlayer(source)
	if player then updateState(player.PlayerData) end
end)

AddEventHandler(prefix .. ':Server:OnMoneyChange', function(source, account)
	if not moneyItems[source] or not server.accounts[account == 'cash' and 'money' or account] then return end

	local player = getPlayer(source)
	if player then updateMoney(player) end
end)

---@diagnostic disable-next-line: duplicate-set-field
function server.setPlayerData(player)
	return {
		source = player.source,
		name = player.name,
		groups = getGroups(player),
		sex = player.charinfo.gender,
		dateofbirth = player.charinfo.birthdate,
	}
end

---Adds the names that scripts for qb-inventory use.
---@param item SlotWithItem?
local function toQbItem(item)
	if not item then return end

	item = table.clone(item)
	item.info = item.metadata
	item.amount = item.count

	return item
end

---@param items table<number, SlotWithItem>?
local function toQbItems(items)
	local converted = {}

	for key, item in pairs(items or {}) do converted[key] = toQbItem(item) end

	return converted
end

---@diagnostic disable-next-line: duplicate-set-field
function server.syncInventory(inv)
	local counts = moneyItems[inv.id]
	if not counts then return end

	local player = getPlayer(inv.id)
	if not player then return end

	if QBCore then player.Functions.SetPlayerData('items', toQbItems(inv.items)) end

	for item, amount in pairs(Inventory.GetAccountItemCounts(inv) or {}) do
		local difference = counts[item] and amount - counts[item] or 0

		if difference ~= 0 then
			local account = toAccount(item)
			local reason = ('Sync %s with inventory'):format(account)
			local success

			counts[item] = amount

			-- Only the difference: the framework may be in the middle of changing the balance itself.
			if difference > 0 then
				success = player.Functions.AddMoney(account, difference, reason)
			else
				success = player.Functions.RemoveMoney(account, -difference, reason)
			end

			if success == false then
				player = getPlayer(inv.id)
				if player and moneyItems[inv.id] then updateMoney(player) end
			end
		end
	end
end

---@diagnostic disable-next-line: duplicate-set-field
function server.hasLicense(inv, license)
	local player = getPlayer(inv.id)
	local licences = player and player.PlayerData.metadata.licences

	return licences and licences[license]
end

---@diagnostic disable-next-line: duplicate-set-field
function server.buyLicense(inv, license)
	local player = getPlayer(inv.id)
	if not player then return end

	local licences = player.PlayerData.metadata.licences or {}

	if licences[license.name] then
		return false, 'already_have'
	elseif Inventory.GetItemCount(inv, 'money') < license.price then
		return false, 'can_not_afford'
	end

	Inventory.RemoveItem(inv, 'money', license.price)
	licences[license.name] = true
	player.Functions.SetMetaData('licences', licences)

	return true, 'have_purchased'
end

---@diagnostic disable-next-line: duplicate-set-field
function server.isPlayerBoss(playerId, groupName)
	local player = getPlayer(playerId)
	if not player then return false end

	for _, group in pairs({ player.PlayerData.job or false, player.PlayerData.gang or false }) do
		if group and group.name == groupName then
			return group.isboss == true or type(group.grade) == 'table' and group.grade.isboss == true
		end
	end

	return false
end

---@param itemName string
local function getUseCallback(itemName)
	-- Cobalt keeps the items of QBCore scripts in its qb-core bridge.
	local core = QBCore or exports['qb-core']:GetCoreObject()
	local usable = core.Functions.CanUseItem(itemName)

	-- Older versions of qb-core return the function itself. Functions of other resources are tables too.
	if type(usable) == 'table' and not rawget(usable, '__cfx_functionReference') then return usable.func end

	return usable
end

function server.UseItem(source, itemName, data)
	local callback = getUseCallback(itemName)

	return callback and callback(source, toQbItem(data))
end

---@type table<string, table<string, number>>
local itemStatus = {}

for name, item in pairs(lib.load('data.items') or {}) do
	itemStatus[name] = item.client and item.client.status
end

---@param source number
---@param name string
---@param value number
local function addStatus(source, name, value)
	-- compatibility for ESX style values
	if value > 100 or value < -100 then value = value * 0.0001 end

	if isCobalt then
		if name == 'hunger' or name == 'thirst' then
			exports.cobalt_core:AddNeed(source, name, value)
		elseif name == 'stress' and GetResourceState('cobalt_hud') == 'started' then
			exports.cobalt_hud:AddStress(source, value)
		end

		return
	end

	local player = getPlayer(source)
	local current = player and player.PlayerData.metadata[name]
	if type(current) ~= 'number' then return end

	player.Functions.SetMetaData(name, lib.math.clamp(current + value, 0, 100))

	local metadata = getPlayer(source).PlayerData.metadata

	if name == 'stress' then
		TriggerClientEvent('hud:client:UpdateStress', source, metadata.stress)
	else
		TriggerClientEvent('hud:client:UpdateNeeds', source, metadata.hunger, metadata.thirst)
	end
end

-- On the server, so that players cannot feed themselves by sending an event.
AddEventHandler('ox_inventory:usedItem', function(source, itemName)
	for name, value in pairs(itemStatus[itemName] or {}) do addStatus(source, name, value) end
end)

---Only used for items that were saved by the inventory of the framework.
server.convertStoredItems = convertItems

if QBCore then
	setPlayerMethods = lib.load('modules.bridge.qb.compatibility')(QBCore, getUseCallback, toQbItem, toQbItems)
end

CreateThread(function()
	-- Before anyone's inventory is loaded, because items that do not exist are lost.
	if QBCore then lib.load('modules.bridge.qb.items')(QBCore.Shared.Items) end

	db.setup({
		user = { table = 'players', col = 'citizenid' },
		vehicle = { table = 'player_vehicles', col = 'plate' },
	})

	local players = QBCore and QBCore.Functions.GetQBPlayers() or {}

	if isCobalt then
		for _, id in pairs(exports.cobalt_core:GetPlayers()) do players[id] = getPlayer(id) end
	end

	for _, player in pairs(players) do CreateThread(function() setupPlayer(player) end) end
end)
