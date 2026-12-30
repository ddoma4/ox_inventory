local Items = require 'modules.items.server'

-- ox_inventory has its own weapons, ammo and attachments.
local ignored = { 'weapon_', 'pistol_', 'pistol50_', 'revolver_', 'smg_', 'combatpdw_', 'shotgun_', 'rifle_', 'carbine_', 'gusenberg_', 'sniper_', 'snipermax_', 'tint_', '_ammo' }

---@param name string
local function isIgnored(name)
	for i = 1, #ignored do
		if name:find(ignored[i], 1, true) then return true end
	end

	return false
end

---@param value any
local function quote(value)
	-- %q breaks lines with a backslash, which is hard to read.
	return (('%q'):format(tostring(value)):gsub('\\\n', '\\n'))
end

---@param name string
---@param item table
local function toLua(name, item)
	local lines = {
		('\t[%s] = {'):format(quote(name)),
		('\t\tlabel = %s,'):format(quote(item.label)),
		('\t\tweight = %s,'):format(item.weight),
		('\t\tstack = %s,'):format(item.stack),
		('\t\tclose = %s,'):format(item.close),
	}

	if item.description and item.description ~= '' then lines[#lines + 1] = ('\t\tdescription = %s,'):format(quote(item.description)) end
	if item.image then lines[#lines + 1] = ('\t\tclient = { image = %s },'):format(quote(item.image)) end

	lines[#lines + 1] = '\t},'

	return table.concat(lines, '\n')
end

---Copies the items of qb-core that ox_inventory does not have to data/items.lua.
---@param qbItems table<string, table>
return function(qbItems)
	local names, added = {}, {}

	for name, item in pairs(qbItems or {}) do
		if type(item) == 'table' and type(name) == 'string' and not Items(name) and not isIgnored(name) then names[#names + 1] = name end
	end

	if #names == 0 then return end

	table.sort(names)

	for i = 1, #names do
		local name, source = names[i], qbItems[names[i]]
		local item = {
			name = name,
			label = source.label or name,
			weight = tonumber(source.weight) or 0,
			stack = not source.unique,
			close = source.shouldClose ~= false,
			description = source.description,
			image = type(source.image) == 'string' and source.image or nil,
		}

		added[i] = toLua(name, item)
		item.image = nil
		-- Known at once, so that nobody loses these items before the restart.
		Items()[name] = item
	end

	local file = LoadResourceFile(shared.resource, 'data/items.lua')
	local body = file and file:match('^(.*)}%s*$')

	if not body then return lib.print.error('could not add the items of qb-core, because data/items.lua does not end with }') end

	body = body:gsub('%s+$', '')
	if not body:find('[,{]$') then body = body .. ',' end

	SaveResourceFile(shared.resource, 'data/items.lua', ('%s\n\n%s\n}\n'):format(body, table.concat(added, '\n\n')), -1)
	lib.print.info(('added %s items of qb-core to data/items.lua. Restart ox_inventory once, so that players see them'):format(#names))
end
