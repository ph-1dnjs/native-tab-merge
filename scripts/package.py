import json
from zipfile import ZipFile,ZIP_DEFLATED
from pathlib import Path
p=Path(__file__).resolve().parents[1]
manifest=json.loads((p/'package.json').read_text())
manifest['publisher']='local-una'
version=manifest['version']
with ZipFile(p/f'native-tab-merge-{version}.vsix','w',ZIP_DEFLATED) as z:
 z.write(p/'icon.png','extension/icon.png')
 z.writestr('extension/package.json',json.dumps(manifest,indent=2))
 for f in p.glob('*'):
  if f.name=='README.md' or f.suffix in ['.js','.cjs']: z.write(f,'extension/'+f.name)
 z.writestr('[Content_Types].xml','<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">'+''.join(f'<Default Extension="{k}" ContentType="{v}"/>' for k,v in [('vsixmanifest','text/xml'),('json','application/json'),('cjs','application/javascript'),('js','application/javascript'),('md','text/markdown'),('png','image/png')])+'</Types>')
 z.writestr('extension.vsixmanifest',f'''<PackageManifest Version="1.1.0" xmlns="http://schemas.microsoft.com/developer/vsx-schema/2011">
<Metadata><Identity Language="en-US" Id="native-tab-merge" Version="{version}" Publisher="local-una"/>
<DisplayName>Native Tab Merge</DisplayName><Description>Bring all your VS Code projects together.</Description>
<Icon>extension/icon.png</Icon>
<Properties><Property Id="Microsoft.VisualStudio.Code.Engine" Value="^1.103.1"/></Properties></Metadata>
<Installation><InstallationTarget Id="Microsoft.VisualStudio.Code"/></Installation><Dependencies/>
<Assets><Asset Type="Microsoft.VisualStudio.Code.Manifest" Path="extension/package.json" Addressable="true"/>
<Asset Type="Microsoft.VisualStudio.Services.Content.Details" Path="extension/README.md" Addressable="true"/>
<Asset Type="Microsoft.VisualStudio.Services.Icons.Default" Path="extension/icon.png" Addressable="true"/></Assets></PackageManifest>''')
