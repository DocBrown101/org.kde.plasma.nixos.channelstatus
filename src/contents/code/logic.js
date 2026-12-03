function resolveLanguage(language, localeName) {
    if (!language || language === "auto") {
        return localeName.startsWith("de") ? "de" : "en";
    }
    return language;
}

function tr(lang, de, en) {
    if (arguments.length === 3) {
        return lang === "de" ? de : en;
    }
    // Mit Plural: tr(lang, deSing, dePlur, enSing, enPlur, count)
    var deSingular = de;
    var dePlural = en;
    var enSingular = arguments[3];
    var enPlural = arguments[4];
    var count = arguments[5];
    
    var text = "";
    if (lang === "de") {
        text = count === 1 ? deSingular : dePlural;
    } else {
        text = count === 1 ? enSingular : enPlural;
    }
    return text.replace("%1", count);
}

function fetchAPI(url, callback, lang) {
    var xhr = new XMLHttpRequest();
    var hasResponded = false;

    function respond(payload) {
        if (hasResponded) {
            return;
        }
        hasResponded = true;
        callback(payload);
    }

    xhr.timeout = 10000;
    xhr.onreadystatechange = function() {
        if (xhr.readyState !== XMLHttpRequest.DONE || hasResponded) {
            return;
        }

        if (xhr.status === 200) {
            try {
                respond({status: "success", data: JSON.parse(xhr.responseText)});
            } catch (e) {
                respond({status: "network_error", error: tr(lang, "Ungültige API-Antwort", "Invalid API response")});
            }
        } else {
            respond({status: "network_error", error: tr(lang, "Keine Verbindung", "No connection")});
        }
    };
    xhr.onerror = function() {
        respond({status: "network_error", error: tr(lang, "Keine Verbindung", "No connection")});
    };
    xhr.ontimeout = function() {
        respond({status: "network_error", error: "Timeout"});
    };

    try {
        xhr.open("GET", url);
        xhr.send();
    } catch (e) {
        respond({status: "network_error", error: e.toString()});
    }
}

function fetchChannelsStatus(callback, lang) {
    console.log("=== Lade gebündelte Channel-Daten ===");

    fetchAPI("https://prometheus.nixos.org/api/v1/query?query=channel_update_time", function(updateResult) {
        if (updateResult.status !== "success") {
            callback({status: "network_error", channels: [], error: updateResult.error});
            return;
        }
        if (!isValidPrometheusResponse(updateResult.data)) {
            callback({status: "network_error", channels: [], error: tr(lang, "Ungültige API-Antwort", "Invalid API response")});
            return;
        }

        fetchAPI("https://prometheus.nixos.org/api/v1/query?query=channel_revision", function(revResult) {
            var revisionData = revResult.status === "success" && isValidPrometheusResponse(revResult.data) ? revResult.data : null;
            fetchAPI("https://prometheus.nixos.org/api/v1/query?query=hydra_job_failed", function(buildResult) {
                var buildData = buildResult.status === "success" && isValidPrometheusResponse(buildResult.data) ? buildResult.data : null;
                var channels = parseAllChannels(updateResult.data, revisionData, lang, buildData);

                callback({
                    status: "success",
                    channels: channels,
                    revisionStatus: revResult.status
                });
            }, lang);
        }, lang);
    }, lang);
}

function isValidPrometheusResponse(response) {
    return response &&
            response.status === "success" &&
            response.data &&
            response.data.result &&
            typeof response.data.result.length === "number";
}

function getChannelName(version) {
    if (!version) return "nixos-";
    if (version.indexOf("nixos-") === 0 || version.indexOf("nixpkgs-") === 0) {
        return version;
    }
    return "nixos-" + version;
}

function formatChannelLabel(channelName) {
    var channel = getChannelName(channelName);

    if (channel.indexOf("nixos-") === 0) {
        return "NixOS " + channel.substring(6);
    }

    if (channel.indexOf("nixpkgs-") === 0) {
        return "nixpkgs " + channel.substring(8);
    }

    return channel;
}

function findChannelStatusInList(channels, version, lang) {
    var channelName = getChannelName(version);

    for (var i = 0; i < channels.length; i++) {
        if (channels[i].channel === channelName) {
            return {
                lastUpdated: channels[i].lastUpdated,
                rawDateTime: channels[i].rawDateTime,
                timestamp: channels[i].timestamp,
                commit: channels[i].commit,
                fullCommit: channels[i].fullCommit,
                buildProblem: channels[i].buildProblem,
                status: "success",
                channel: channelName
            };
        }
    }

    return {
        lastUpdated: tr(lang, "Channel nicht gefunden", "Channel not found"),
        commit: "",
        fullCommit: "",
        status: "not_found",
        channel: channelName
    };
}

function updateRelativeTimes(channels, lang) {
    return channels.map(function(channel) {
        var updatedChannel = {};
        for (var key in channel) {
            updatedChannel[key] = channel[key];
        }

        if (updatedChannel.rawDateTime) {
            updatedChannel.lastUpdated = formatDateTime(new Date(updatedChannel.rawDateTime), lang);
        }

        return updatedChannel;
    });
}

function filterChannels(channels, hideEndOfLifeChannels, hideDeprecatedChannels) {
    if (!hideEndOfLifeChannels && !hideDeprecatedChannels) return channels;

    return channels.filter(function(channel) {
        return (!hideEndOfLifeChannels || channel.lifecycleStatus !== "unmaintained") &&
               (!hideDeprecatedChannels || channel.lifecycleStatus !== "deprecated");
    });
}

function parseAllChannels(updateData, revisionData, lang, buildData) {
    if (!isValidPrometheusResponse(updateData)) return [];

    var revisionMap = {};
    if (revisionData && revisionData.data && revisionData.data.result) {
        revisionData.data.result.forEach(function(item) {
            if (!item.metric || !item.metric.channel) return;
            var revision = item.metric.revision || "";
            revisionMap[item.metric.channel] = {
                commit: revision.substring(0, 7),
                fullCommit: revision,
                status: item.metric.status
            };
        });
    }

    var buildProblemMap = {};
    if (isValidPrometheusResponse(buildData)) {
        buildData.data.result.forEach(function(item) {
            if (!item.metric || !item.metric.channel || !item.value || item.value.length < 2) return;
            if (item.value[1] !== "0" && item.value[1] !== "1") return;
            buildProblemMap[item.metric.channel] = item.value[1] === "1";
        });
    }

    var channels = updateData.data.result.map(function(item) {
        if (!item.metric || !item.metric.channel || !item.value || item.value.length < 2) {
            return null;
        }

        var channelName = item.metric.channel;
        var timestamp = parseFloat(item.value[1]);
        if (isNaN(timestamp)) {
            return null;
        }

        var date = new Date(timestamp * 1000);
        var revision = revisionMap[channelName] || {commit: "", fullCommit: ""};
        var buildProblem = buildProblemMap[channelName];

        return {
            channel: channelName,
            lastUpdated: formatDateTime(date, lang),
            rawDateTime: date.toISOString(),
            timestamp: timestamp,
            commit: revision.commit,
            fullCommit: revision.fullCommit,
            lifecycleStatus: revision.status,
            buildProblem: revision.status === "unmaintained" ? false : (buildProblem === undefined ? null : buildProblem)
        };
    }).filter(function(channel) {
        return channel !== null;
    });

    channels.sort(function(a, b) {
        return a.channel.localeCompare(b.channel);
    });

    console.log("✓", channels.length, "Channels geladen");
    return channels;
}

function formatDateTime(date, lang) {
    var now = new Date();
    var diffMs = now - date;
    var diffMinutes = Math.floor(diffMs / (1000 * 60));
    var diffHours = Math.floor(diffMinutes / 60);
    var diffDays = Math.floor(diffHours / 24);

    if (diffMinutes < 1) return tr(lang, "gerade eben", "just now");
    if (diffMinutes < 60) {
        return tr(lang, "vor %1 Minute", "vor %1 Minuten", "%1 minute ago", "%1 minutes ago", diffMinutes);
    }
    if (diffHours < 24) {
        return tr(lang, "vor %1 Stunde", "vor %1 Stunden", "%1 hour ago", "%1 hours ago", diffHours);
    }
    if (diffDays < 30) {
        var remainingHours = diffHours % 24;
        if (remainingHours >= 12) {
            diffDays = diffDays + "½";
        }
        return tr(lang, "vor %1 Tag", "vor %1 Tagen", "%1 day ago", "%1 days ago", diffDays);
    }
    return Qt.formatDate(date, "dd.MM.yyyy");
}
