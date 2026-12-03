const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { test } = require("node:test");
const vm = require("node:vm");

const logic = readFileSync("src/contents/code/logic.js", "utf8");
const qml = readFileSync("src/contents/ui/main.qml", "utf8");
const response = result => ({ status: "success", data: { result } });
const sample = (channel, value, metric = {}) => ({ metric: { channel, ...metric }, value: [0, value] });
const updates = response([
    sample("nixos-unstable", "1700000000"),
    sample("nixos-26.05", "1700000000"),
    sample("nixos-25.11", "1700000000")
]);
const revisions = response([
    sample("nixos-unstable", "1", { revision: "abcdef123456", status: "rolling" }),
    sample("nixos-26.05", "1", { status: "stable" }),
    sample("nixos-25.11", "1", { status: "unmaintained" })
]);

function loadLogic() {
    const context = vm.createContext({
        console: { log() {} },
        Qt: { formatDate: date => date.toISOString().slice(0, 10) }
    });
    vm.runInContext(logic, context);
    return context;
}

test("the selected language overrides the locale unless set to Auto", () => {
    const context = loadLogic();
    assert.equal(context.resolveLanguage("de", "en_US"), "de");
    assert.equal(context.resolveLanguage("en", "de_DE"), "en");
    assert.equal(context.resolveLanguage("auto", "de_AT"), "de");
    assert.equal(context.resolveLanguage("auto", "fr_FR"), "en");
    assert.equal(context.resolveLanguage("", "de_DE"), "de");
});

test("build failures match channels and exclude unmaintained releases", () => {
    const context = loadLogic();
    const builds = response([
        sample("nixos-26.05", "0"),
        sample("nixos-25.11", "1"),
        sample("nixos-unstable", "1")
    ]);
    const channels = context.parseAllChannels(updates, revisions, "en", builds);
    assert.equal(context.findChannelStatusInList(channels, "unstable", "en").buildProblem, true);
    assert.equal(context.findChannelStatusInList(channels, "26.05", "en").buildProblem, false);
    assert.equal(context.findChannelStatusInList(channels, "25.11", "en").buildProblem, false);
    const updated = context.updateRelativeTimes(channels, "de");
    const selected = context.findChannelStatusInList(updated, "unstable", "de");
    assert.equal(selected.buildProblem, true);
    assert.equal(selected.status, "success");
    assert.equal(selected.fullCommit, "abcdef123456");
});

test("the list filters hide end-of-life and deprecated channels independently without changing the cache", () => {
    const context = loadLogic();
    const updateData = response([...updates.data.result, sample("nixos-26.11", "1700000000")]);
    const revisionData = response([
        ...revisions.data.result,
        sample("nixos-26.11", "1", { status: "deprecated" })
    ]);
    const channels = context.parseAllChannels(updateData, revisionData, "en");
    for (const [hideEndOfLife, hideDeprecated, expected] of [
        [false, false, ["nixos-25.11", "nixos-26.05", "nixos-26.11", "nixos-unstable"]],
        [true, false, ["nixos-26.05", "nixos-26.11", "nixos-unstable"]],
        [false, true, ["nixos-25.11", "nixos-26.05", "nixos-unstable"]],
        [true, true, ["nixos-26.05", "nixos-unstable"]]
    ]) {
        const visible = context.filterChannels(channels, hideEndOfLife, hideDeprecated);
        assert.deepEqual(Array.from(visible, channel => channel.channel), expected);
    }

    assert.equal(context.findChannelStatusInList(channels, "25.11", "en").status, "success");
    assert.equal(context.findChannelStatusInList(channels, "26.11", "en").status, "success");
});

test("channels without lifecycle data stay visible", () => {
    const context = loadLogic();
    for (const revisionData of [null, response([sample("nixos-25.11", "1")])]) {
        const channels = context.parseAllChannels(updates, revisionData, "en");
        assert.equal(context.filterChannels(channels, true, true).length, 3);
    }
});

test("missing or invalid build data stays unknown", () => {
    const context = loadLogic();
    for (const builds of [null, {}, response([]), response([
        {},
        sample("nixos-unstable", "NaN"),
        { metric: { channel: "nixos-unstable" } },
        sample("nixos-26.05", "0")
    ])]) {
        const channels = context.parseAllChannels(updates, revisions, "en", builds);
        assert.equal(context.findChannelStatusInList(channels, "unstable", "en").buildProblem, null);
    }
});

test("build fetch failures do not discard update and revision data", () => {
    for (const buildResult of [
        { status: "network_error" },
        { status: "success", data: {} },
        { status: "success", data: response([sample("nixos-unstable", "1")]) }
    ]) {
        const context = loadLogic();
        const requests = [];
        const results = [{ status: "success", data: updates }, { status: "success", data: revisions }, buildResult];
        context.fetchAPI = (url, callback) => {
            requests.push(url.split("query=")[1]);
            callback(results.shift());
        };
        let result;
        context.fetchChannelsStatus(value => { result = value; }, "en");
        assert.deepEqual(requests, ["channel_update_time", "channel_revision", "hydra_job_failed"]);
        assert.equal(result.status, "success");
        const selected = context.findChannelStatusInList(result.channels, "unstable", "en");
        assert.equal(selected.fullCommit, "abcdef123456");
        assert.equal(selected.buildProblem, buildResult.data?.data ? true : null);
    }
});

test("build problems take priority over age warnings in the status color", () => {
    const context = vm.createContext({
        root: { channelStatus: { status: "success" }, warningThresholdHours: 48 },
        Kirigami: { Theme: { negativeTextColor: "red", positiveTextColor: "green", highlightColor: "blue" } },
        isOlderThanThreshold: () => true
    });
    vm.runInContext(qml.match(/    function getStatusColor\(\) \{[\s\S]*?\n    \}/)[0], context);
    context.root.channelStatus.buildProblem = true;
    assert.equal(context.getStatusColor(), "red");
    context.root.channelStatus.buildProblem = false;
    assert.equal(context.getStatusColor(), "#ff9500");
    context.isOlderThanThreshold = () => false;
    assert.equal(context.getStatusColor(), "green");
    context.root.channelStatus.buildProblem = null;
    assert.equal(context.getStatusColor(), "green");
    context.root.channelStatus.status = "loading";
    assert.equal(context.getStatusColor(), "blue");
});
