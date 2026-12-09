-- tests/test_locales.lua
local i18n = require("game.platform.i18n")
local en = require("game.data.locales.en")

local expected = { "en", "ru", "pt", "tr", "es", "de", "fr", "it", "pl", "id" }
for i, code in ipairs(expected) do
	if i18n.LANGS[i] ~= code then
		error("i18n.LANGS mismatch at " .. i .. ": " .. tostring(i18n.LANGS[i]) .. " != " .. code)
	end
end

for _, code in ipairs(expected) do
	local t = i18n.table(code)
	if not t then error("no locale table: " .. code) end
	for k, v in pairs(en) do
		if type(v) ~= "string" or v == "" then error("bad en key: " .. k) end
		if type(t[k]) ~= "string" or t[k] == "" then
			error(code .. " missing key: " .. k)
		end
	end
	for k in pairs(t) do
		if en[k] == nil then error(code .. " extra key: " .. k) end
	end
end

print("test_locales: OK")
