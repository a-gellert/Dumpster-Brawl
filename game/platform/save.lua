-- Сохранение прогресса: sys.save/sys.load. Вне HTML5 (юниты) возвращает nil.
local M = {}

M.APP = "dumpsterbrawl"
M.FILE = "progress"

local function path(file)
	if not sys or type(sys.get_save_file) ~= "function" then return nil end
	local ok, p = pcall(sys.get_save_file, M.APP, file or M.FILE)
	if not ok then return nil end
	return p
end

-- Возвращает таблицу или nil, если файла нет / он битый.
function M.load(file)
	local p = path(file)
	if p and type(sys.load) == "function" then
		local ok, data = pcall(sys.load, p)
		if ok and type(data) == "table" then return data end
	end
	return nil
end

-- save(tbl) или save(file, tbl). true при успешной записи.
function M.save(a, b)
	local file, tbl
	if type(a) == "table" then
		tbl = a
		file = M.FILE
	else
		file = a
		tbl = b
	end
	if type(tbl) ~= "table" then return false end
	local p = path(file)
	if not p or type(sys.save) ~= "function" then return false end
	local ok = pcall(sys.save, p, tbl)
	return ok
end

function M.clear(file)
	local p = path(file)
	if p and type(sys.delete) == "function" then pcall(sys.delete, p) end
end

return M
