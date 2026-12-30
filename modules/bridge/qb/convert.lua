local Items = require 'modules.items.server'

---@param item OxServerItem
---@param data table
---@param owner? string
---@return table
local function getMetadata(item, data, owner)
	local source = type(data.info) == 'table' and data.info or type(data.metadata) == 'table' and data.metadata or {}
	local metadata = {}

	for key, value in pairs(source) do metadata[key] = value end

	if item.weapon then
		metadata.serial = metadata.serial or metadata.serie
		metadata.durability = metadata.durability or metadata.quality
		metadata.components = {}
	elseif item.name == 'identification' and not next(metadata) then
		metadata.type = owner or ''
	end

	-- Fields that only mean something to the old inventory.
	metadata.serie, metadata.quality, metadata.attachments, metadata.created = nil, nil, nil, nil

	return metadata
end

---@param data table
---@return number?
local function getSlot(data)
	if data.slot then return tonumber(data.slot) end

	-- cobalt_inventory has rows of five.
	if data.x and data.y then return data.y * 5 + data.x + 1 end
end

---Converts items that were saved by qb-inventory or cobalt_inventory.
---@param items table?
---@param owner? string The name of the player.
---@return { name: string, count: number, slot: number, metadata: table }[]? converted nil if there is nothing to convert.
return function(items, owner)
	if type(items) ~= 'table' then return end

	local needed = false

	for _, data in pairs(items) do
		if type(data) == 'table' and data.amount and not data.count then needed = true end
	end

	if not needed then return end

	local converted, used, waiting, unknown = {}, {}, {}, {}

	local function add(item, count, slot, metadata)
		used[slot] = true
		converted[#converted + 1] = { name = item.name, count = count, slot = slot, metadata = metadata }
	end

	for _, data in pairs(items) do
		local item = type(data) == 'table' and Items(data.name)
		local count = item and tonumber(data.amount or data.count) or 0

		if not item then
			unknown[#unknown + 1] = type(data) == 'table' and tostring(data.name) or nil
		elseif count > 0 then
			local slot = getSlot(data)

			-- Items that cannot be stacked get a slot each.
			for _ = 1, item.stack and 1 or count do
				local metadata, amount = Items.Metadata(nil, item, getMetadata(item, data, owner), item.stack and count or 1)

				if slot and slot > 0 and not used[slot] then
					add(item, amount, slot, metadata)
				else
					waiting[#waiting + 1] = { item, amount, metadata }
				end
			end
		end
	end

	local free = 1

	for i = 1, #waiting do
		while used[free] do free += 1 end
		add(waiting[i][1], waiting[i][2], free, waiting[i][3])
	end

	if #unknown > 0 then
		lib.print.warn(('%s had items that are not in data/items.lua, so they were left out: %s'):format(owner or 'an inventory', table.concat(unknown, ', ')))
	end

	return converted
end
