# NixOS Channel Status Widget

A KDE Plasma 6 plasmoid that displays the current status of NixOS channels directly on your desktop or panel. Monitor channel updates, view commit hashes, and track all available NixOS channels with automatic refresh functionality.

[![Download on opendesktop.org](https://img.shields.io/badge/Download-opendesktop.org-blue)](https://www.opendesktop.org/p/2332279)

## Screenshot

![Preview](https://github.com/DocBrown101/org.kde.plasma.nixos.channelstatus/blob/main/docs/screenshot.png)

## Features

- **Real-time Channel Monitoring**: Display the last update time and current commit hash for your selected NixOS channel
- **All Channels Overview**: View status for all available NixOS channels in a scrollable list
- **Interactive Channel List**: Select the monitored channel directly from the channel overview
- **Automatic Refresh**: Configurable update interval
- **Visual Status Indicators**: Color-coded status
- **Build Problem Warnings**: Show build problems per channel and highlight the selected channel in red
- **Configurable Warning Threshold**: Choose when stale channels should be highlighted
- **Optional Update Notifications**: Get notified when the selected channel moves to a new commit
- **Bilingual Support**: German and English interface
- **Network Resilience**: Automatic retry mechanism
- **Compact & Full Views**: Compact panel view and expanded popup with detailed information

## Installation

### Method 1: Download from opendesktop.org

1. Visit the [widget page](https://www.opendesktop.org/p/2332279)
2. Download the `.plasmoid` file
3. Install using one of these methods:
   - Right-click the file and select "Install Plasma Widget"
   - Or run: `kpackagetool6 -t Plasma/Applet -i org.kde.plasma.nixos.channelstatus.plasmoid`
4. Add the widget to your desktop or panel by right-clicking and selecting "Add Widgets..."

### Method 2: Install with Nix

The package flake supports `x86_64-linux` and `aarch64-linux`. You need a Plasma 6 session and Nix with flakes enabled.

**Home Manager (declarative):** Add the widget to the `inputs` in your `flake.nix`:

```nix
inputs.nixos-channelstatus = {
  url = "github:DocBrown101/org.kde.plasma.nixos.channelstatus";
  inputs.nixpkgs.follows = "nixpkgs";
};
```

In the example above, `nixpkgs` is the input in your own flake. Pass it and the other inputs to Home Manager with `extraSpecialArgs = { inherit inputs; };` (use `home-manager.extraSpecialArgs` if Home Manager is a NixOS module). Then add the package in your Home Manager configuration:

```nix
{ inputs, pkgs, ... }:
{
  home.packages = [
    inputs.nixos-channelstatus.packages.${pkgs.stdenv.hostPlatform.system}.default
  ];
}
```

Apply your configuration as usual. To update the widget, run `nix flake update nixos-channelstatus` in your configuration directory and apply it again.

**Without Home Manager:** Install it into your user profile:

```bash
nix profile install github:DocBrown101/org.kde.plasma.nixos.channelstatus
```

After installation, add **NixOS Channel-Status** via Plasma's **Add Widgets…** menu. If it does not appear, log out and back in so Plasma can pick up the profile's data paths.

### Method 3: Build from Source

1. Clone this repository:

   ```bash
   git clone https://github.com/DocBrown101/org.kde.plasma.nixos.channelstatus.git
   cd org.kde.plasma.nixos.channelstatus
   ```

2. Create the plasmoid package:

   ```bash
   cd src
   zip -r ../org.kde.plasma.nixos.channelstatus.plasmoid *
   ```

3. Install the widget:
   ```bash
   kpackagetool6 -t Plasma/Applet -i ../org.kde.plasma.nixos.channelstatus.plasmoid
   ```

## Configuration

After adding the widget to your panel, configure it by right-clicking and selecting "Configure Widget":

- **Channel**: Select which channel to monitor (e.g., 26.05 or unstable)
- **Update Interval**: Set the refresh frequency in minutes (5-1440, default: 30)
- **Warning Threshold**: Set after how many hours without an update the channel should be highlighted (default: 48)
- **Update Notifications**: Optionally show a Plasma notification when the selected channel changes commit
- **Hide End-of-Life Channels**: Hide these channels from the overview by default without changing the selected channel
- **Hide Deprecated Channels**: Optionally hide deprecated channels from the overview without changing the selected channel (off by default)
- **Language**: Choose interface language (auto-detect, German, or English)

### Compact View

The compact panel view displays:

- Channel name (e.g., "NixOS 26.11")
- Time since last update (e.g., "vor 17 Stunden" or "17 hours ago")
- Status indicator (✓, ⚠️, ⏳, 🔄, ❓)

### Full Popup View

Expand the widget to see:

- Detailed status for your selected channel
- Interactive channel list with Deprecated and End of life labels
- Clickable commit hashes linking to GitHub
- Refresh and "Nix Channel Status" web buttons
- Countdown to next automatic update

## Development & Testing

### Requirements

- KDE Plasma 6.0 or later
- Qt 6 or later
- Plasma SDK (for `plasmoidviewer`)

Install Plasma SDK:

```bash
# On NixOS
nix-shell -p kdePackages.plasma-sdk

# On other distributions
sudo apt install kdePackages.plasma-sdk  # Ubuntu/Debian
sudo dnf install kdePackages.plasma-sdk   # Fedora
```

### Testing the Widget

Test without installing to your system:

```bash
cd src
plasmoidviewer --applet .
```

Or test the installed widget:

```bash
plasmawindowed org.kde.plasma.nixos.channelstatus
```

### Build Package

Create the distributable `.plasmoid` file:

```bash
cd src
zip -r ../org.kde.plasma.nixos.channelstatus.plasmoid *
```

### Logic Tests

With Node.js installed, run from the repository root:

```bash
node --test tests/logic.test.js
```

## API Data Source

This widget fetches data from the official NixOS Prometheus API:

- Channel update times: `https://prometheus.nixos.org/api/v1/query?query=channel_update_time`
- Channel revisions: `https://prometheus.nixos.org/api/v1/query?query=channel_revision`
- Build failures: `https://prometheus.nixos.org/api/v1/query?query=hydra_job_failed`

Web interface reference: [https://status.nixos.org/](https://status.nixos.org/)

## Contributing

Contributions are welcome! Please feel free to submit issues or pull requests.

## License

This project is licensed under the [MIT License](LICENSE).

## Links

- **GitHub Repository**: https://github.com/DocBrown101/org.kde.plasma.nixos.channelstatus
- **Issue Tracker**: https://github.com/DocBrown101/org.kde.plasma.nixos.channelstatus/issues
- **Download Page**: https://www.opendesktop.org/p/2332279
