if not GetConvarBool('inventory:actiontext', true) then return end

local MAX_DISTANCE = 8.0
local OFFSET = vec3(0.0, 0.0, 1.1)

-- Other inventory types use the text of `player`.
local actions = {
	player = { text = 'action_player', icon = 'box-open' },
	otherplayer = { text = 'action_otherplayer', icon = 'magnifying-glass' },
	trunk = { text = 'action_trunk', icon = 'car-rear' },
	glovebox = { text = 'action_glovebox', icon = 'car-side' },
	shop = { text = 'action_shop', icon = 'cart-shopping' },
	stash = { text = 'action_stash', icon = 'boxes-stacked' },
	dumpster = { text = 'action_dumpster', icon = 'dumpster' },
}

---@type table<number, { action: string, drawn?: string, draw?: string, ped?: number }>
local active = {}
local running = false
local supported = true

local function hide(entry)
	if not entry.draw then return end

	pcall(function() exports.ox_lib:removeDraw(entry.draw) end)
	entry.draw, entry.ped, entry.drawn = nil, nil, nil
end

local function show(entry, ped)
	local action = actions[entry.action] or actions.player

	local ok, id = pcall(function()
		return exports.ox_lib:drawText({
			text = locale(action.text),
			icon = action.icon,
			entity = ped,
			offset = OFFSET,
			distance = MAX_DISTANCE,
			size = 15,
			background = true,
		})
	end)

	-- The standard ox_lib has no drawText.
	if not ok then
		supported = false
		return
	end

	entry.draw, entry.ped, entry.drawn = id, ped, entry.action
end

---The ped to draw above, if the player is close and in plain sight.
local function getVisiblePed(serverId)
	local player = GetPlayerFromServerId(serverId)

	if player == -1 then return end

	local ped = GetPlayerPed(player)

	if ped == 0 or not IsEntityVisible(ped) then return end
	if ped == cache.ped then return ped end
	if #(GetEntityCoords(ped) - GetEntityCoords(cache.ped)) > MAX_DISTANCE + 2.0 then return end

	return HasEntityClearLosToEntity(cache.ped, ped, 17) and ped or nil
end

local function start()
	if running then return end

	running = true

	CreateThread(function()
		while supported and next(active) do
			for serverId, entry in pairs(active) do
				-- The state is gone once someone leaves the server.
				if not Player(serverId).state.inventoryAction then
					hide(entry)
					active[serverId] = nil
				else
					local ped = getVisiblePed(serverId)

					if entry.draw and (ped ~= entry.ped or entry.drawn ~= entry.action) then hide(entry) end
					if ped and not entry.draw then show(entry, ped) end
				end
			end

			Wait(300)
		end

		running = false
	end)
end

AddStateBagChangeHandler('inventoryAction', '', function(bagName, _, value)
	local serverId = tonumber(bagName:match('^player:(%d+)$'))

	if not serverId or not supported then return end

	local entry = active[serverId]

	if not value then
		if entry then hide(entry) end
		active[serverId] = nil
		return
	end

	if entry then entry.action = value else active[serverId] = { action = value } end

	-- The new value can be read from the next tick on.
	SetTimeout(0, start)
end)
