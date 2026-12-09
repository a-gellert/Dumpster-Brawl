-- tests/run_tests.lua
package.path = "./?.lua;./?/init.lua;" .. package.path

local suites = {
	"tests.test_lean",
	"tests.test_weapons",
	"tests.test_meta",
	"tests.test_content",
	"tests.test_locales",
	"tests.test_analytics",
	"tests.test_scenery",
	"tests.test_fx",
}

for _, name in ipairs(suites) do
	local ok, err = pcall(require, name)
	if not ok then
		io.stderr:write("FAIL " .. name .. ": " .. tostring(err) .. "\n")
		os.exit(1)
	end
end

print("ALL TESTS OK")
