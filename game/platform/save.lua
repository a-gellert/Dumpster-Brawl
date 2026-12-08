-- Сохранение прогресса: sys.save/sys.load. Вне движка (юнит-тесты) возвращает nil.
local M = {}

M.APP = "duel4x4"
M.FILE = "progress"

local function path()
	if not sys or type(sys.get_save_file) ~= "function" then return nil end
	local ok, p = pcall(sys.get_save_file, M.APP, M.FILE)
	if not ok then return nil end
	return p
end

-- Возвращает таблицу или nil, если файла нет / он битый.
function M.load()
	local p = path()
	if p and type(sys.load) == "function" then
		local ok, data = pcall(sys.load, p)
		if ok and type(data) == "table" then return data end
	end
	return nil
end

-- true при успешной записи.
function M.save(tbl)
	if type(tbl) ~= "table" then return false end
	local p = path()
	if not p or type(sys.save) ~= "function" then return false end
	local ok = pcall(sys.save, p, tbl)
	return ok
end

function M.clear()
	local p = path()
	if p and type(sys.delete) == "function" then pcall(sys.delete, p) end
end

return M
