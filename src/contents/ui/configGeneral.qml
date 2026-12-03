import QtQuick
import QtQuick.Layouts
import QtQuick.Controls as QQC2
import org.kde.kirigami as Kirigami
import "../code/logic.js" as Logic

ColumnLayout {
    id: root
    
    property alias cfg_channelVersion: channelVersionField.text
    property alias cfg_updateInterval: updateIntervalSpinBox.value
    property alias cfg_notifyOnChannelUpdate: notifyOnChannelUpdateCheckBox.checked
    property alias cfg_hideEndOfLifeChannels: hideEndOfLifeChannelsCheckBox.checked
    property alias cfg_hideDeprecatedChannels: hideDeprecatedChannelsCheckBox.checked
    property alias cfg_warningThresholdHours: warningThresholdSpinBox.value
    property string cfg_language

    readonly property string currentLanguage: Logic.resolveLanguage(root.cfg_language, Qt.locale().name)

    function tr(de, en) {
        return Logic.tr(root.currentLanguage, de, en);
    }
    
    Kirigami.FormLayout {
        
        QQC2.ComboBox {
            id: languageComboBox
            Kirigami.FormData.label: "Sprache / Language:"
            
            model: [
                { text: "Auto", value: "auto" },
                { text: "Deutsch", value: "de" },
                { text: "English", value: "en" }
            ]
            
            textRole: "text"
            valueRole: "value"
            
            currentValue: root.cfg_language || "auto"
            onActivated: root.cfg_language = languageComboBox.currentValue
            
            QQC2.ToolTip.visible: hovered
            QQC2.ToolTip.text: root.tr("Wähle die Anzeigesprache für das Plasmoid",
                                       "Select the display language for the plasmoid")
        }
        
        Item {
            Kirigami.FormData.isSection: true
            height: Kirigami.Units.largeSpacing
        }
        
        QQC2.TextField {
            id: channelVersionField
            Kirigami.FormData.label: "Channel:"
            placeholderText: "26.05"
            
            QQC2.ToolTip.visible: hovered
            QQC2.ToolTip.text: root.tr("Channel-Kurzform oder exakter Channel-Name (z. B. 26.05, nixos-26.05-small, nixpkgs-26.05-darwin)",
                                       "Channel shorthand or exact channel name (e.g. 26.05, nixos-26.05-small, nixpkgs-26.05-darwin)")
        }
        
        QQC2.Label {
            text: root.tr("Beispiele:", "Examples:") + " 26.05, unstable, nixos-26.05-small, nixpkgs-26.05-darwin"
            font.pointSize: Kirigami.Theme.smallFont.pointSize
            color: Kirigami.Theme.disabledTextColor
            wrapMode: Text.WordWrap
            Layout.fillWidth: true
        }
        
        Item {
            Kirigami.FormData.isSection: true
            height: Kirigami.Units.largeSpacing
        }
        
        QQC2.SpinBox {
            id: updateIntervalSpinBox
            Kirigami.FormData.label: root.tr("Aktualisierungsintervall (min):", "Update interval (min):")
            from: 5
            to: 1440
            stepSize: 5
            
            QQC2.ToolTip.visible: hovered
            QQC2.ToolTip.text: root.tr("Wie oft soll der Status automatisch aktualisiert werden? (5–1440 Minuten)",
                                       "How often should the status be automatically updated? (5–1440 minutes)")
        }

        QQC2.SpinBox {
            id: warningThresholdSpinBox
            Kirigami.FormData.label: root.tr("Warnschwelle (h):", "Warning threshold (h):")
            from: 1
            to: 720
            stepSize: 1

            QQC2.ToolTip.visible: hovered
            QQC2.ToolTip.text: root.tr("Ab wie vielen Stunden ohne Channel-Update soll der Status orange werden?",
                                       "After how many hours without a channel update should the status turn orange?")
        }

        QQC2.CheckBox {
            id: notifyOnChannelUpdateCheckBox
            Kirigami.FormData.label: root.tr("Benachrichtigung:", "Notification:")
            text: root.tr("Bei Channel-Update benachrichtigen", "Notify on channel update")

            QQC2.ToolTip.visible: hovered
            QQC2.ToolTip.text: root.tr("Zeigt eine Plasma-Benachrichtigung, wenn sich der Commit des ausgewählten Channels ändert.",
                                       "Shows a Plasma notification when the selected channel changes commit.")
        }
        
        QQC2.CheckBox {
            id: hideEndOfLifeChannelsCheckBox
            Kirigami.FormData.label: root.tr("Channel-Liste:", "Channel list:")
            text: root.tr("End-of-Life-Channels ausblenden", "Hide end-of-life channels")
        }

        QQC2.CheckBox {
            id: hideDeprecatedChannelsCheckBox
            text: root.tr("Veraltete Channels ausblenden", "Hide deprecated channels")
        }

        Item {
            Kirigami.FormData.isSection: true
            height: Kirigami.Units.largeSpacing
        }
        
        QQC2.Label {
            Kirigami.FormData.isSection: true
            text: root.tr("Hinweise:", "Notes:")
            font.bold: true
        }
        
        QQC2.Label {
            text: root.tr("Kurzformen werden als NixOS-Channels interpretiert; exakte Channel-Namen können direkt verwendet werden.",
                          "Shorthands are interpreted as NixOS channels; exact channel names can be used directly.")
            wrapMode: Text.WordWrap
            Layout.fillWidth: true
            font.pointSize: Kirigami.Theme.smallFont.pointSize
        }
    }
}
