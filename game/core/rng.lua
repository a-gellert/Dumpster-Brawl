-- game/core/rng.lua
-- Park-Miller: одинаковые последовательности в Lua 5.1 и LuaJIT.
local M = {}

function M.new(seed)
	local s = math.floor(tonumber(seed) or 1) % 2147483647
	if s <= 0 then s = s + 2147483646 end
	return { seed = s }
end

function M.next(r)
	r.seed = (r.seed * 16807) % 2147483647
	return r.seed / 2147483647
end

function M.range(r, a, b)
	return a + (b - a) * M.next(r)
end

function M.chance(r, p)
	return M.next(r) < p
end

function M.pick(r, list)
	if #list == 0 then return nil end
	return list[math.floor(M.next(r) * #list) + 1]
end

return M
