{
  description = "NixOS Channel Status widget for KDE Plasma 6";

  inputs.nixpkgs.url = "github:NixOS/nixpkgs/nixos-26.11";

  outputs =
    { nixpkgs, ... }:
    let
      plugin = (builtins.fromJSON (builtins.readFile ./src/metadata.json)).KPlugin;
    in
    {
      packages = nixpkgs.lib.genAttrs [ "x86_64-linux" "aarch64-linux" ] (system: {
        default = nixpkgs.legacyPackages.${system}.stdenvNoCC.mkDerivation {
          pname = "nixos-channelstatus";
          version = plugin.Version;
          src = ./src;
          dontBuild = true;

          installPhase = ''
            runHook preInstall
            widgetDir="$out/share/plasma/plasmoids/${plugin.Id}"
            mkdir -p "$widgetDir"
            cp -r . "$widgetDir/"
            runHook postInstall
          '';

          meta = {
            description = plugin.Description;
            homepage = plugin.Website;
            license = nixpkgs.lib.licenses.mit;
          };
        };
      });
    };
}
