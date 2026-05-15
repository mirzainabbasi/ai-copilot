const path = require('path');
const fs = require('fs');
const config = require('../config');

class ExportService {
  async prepareExport(cadModel, format, options = {}) {
    const { units = 'mm', tolerance = 0.01, binaryFormat = true } = options;
    const fileName = `${cadModel.name}_${Date.now()}.${format}`;
    const filePath = path.join(config.uploadPath, 'exports', fileName);

    const exportData = this.generateExportData(cadModel, format, { units, tolerance, binaryFormat });

    fs.mkdirSync(path.dirname(filePath), { recursive: true });
    fs.writeFileSync(filePath, exportData);

    return {
      filePath,
      fileName,
      fileSize: Buffer.byteLength(exportData),
      format,
    };
  }

  generateExportData(cadModel, format, options) {
    const params = cadModel.parameters || {};
    const d = params.dimensions || {};

    switch (format) {
      case 'step':
        return this.generateSTEP(cadModel, options);
      case 'stl':
        return this.generateSTL(cadModel, options);
      case 'iges':
        return this.generateIGES(cadModel, options);
      case 'dxf':
        return this.generateDXF(cadModel, options);
      case 'obj':
        return this.generateOBJ(cadModel, options);
      default:
        throw new Error(`Unsupported format: ${format}`);
    }
  }

  generateSTEP(model, options) {
    const d = model.parameters?.dimensions || {};
    const l = d.length || 100, w = d.width || 50, h = d.height || 10;

    let step = `ISO-10303-21;
HEADER;
FILE_DESCRIPTION(('AI Copilot Generated'),'1');
FILE_NAME('${model.name}.step','${new Date().toISOString()}',('AI Copilot'),(''),'AI Copilot','','');
FILE_SCHEMA(('CONFIG_CONTROL_DESIGN'));
ENDSEC;
DATA;
#1=APPLICATION_CONTEXT('mechanical design');
#2=PRODUCT('${model.name}','${model.partType}',#1);
#3=PRODUCT_DEFINITION('design','',#2,#1);
#4=PRODUCT_DEFINITION_SHAPE('',$,$,#3);
#10=AXIS2_PLACEMENT_3D('',#11,#12,#13);
#11=CARTESIAN_POINT('',(0.,0.,0.));
#12=DIRECTION('',(0.,0.,1.));
#13=DIRECTION('',(1.,0.,0.));
#20=BLOCK('',#10,${l}.0,${w}.0,${h}.0);
ENDSEC;
END-ISO-10303-21;`;
    return step;
  }

  generateSTL(model, options) {
    const binary = options.binaryFormat;
    if (binary) return this.generateBinarySTL(model);
    return this.generateASCIISTL(model);
  }

  generateASCIISTL(model) {
    const d = model.parameters?.dimensions || {};
    const l = d.length || 100, w = d.width || 50, h = d.height || 10;

    return `solid ${model.name}
  facet normal 0 0 -1
    outer loop
      vertex 0 0 0
      vertex ${l} 0 0
      vertex ${l} ${w} 0
    endloop
  endfacet
  facet normal 0 0 -1
    outer loop
      vertex 0 0 0
      vertex ${l} ${w} 0
      vertex 0 ${w} 0
    endloop
  endfacet
  facet normal 0 0 1
    outer loop
      vertex 0 0 ${h}
      vertex ${l} ${w} ${h}
      vertex ${l} 0 ${h}
    endloop
  endfacet
  facet normal 0 0 1
    outer loop
      vertex 0 0 ${h}
      vertex 0 ${w} ${h}
      vertex ${l} ${w} ${h}
    endloop
  endfacet
  ... (simplified - full mesh would be generated)
endsolid ${model.name}`;
  }

  generateBinarySTL(model) {
    const d = model.parameters?.dimensions || {};
    const header = Buffer.alloc(80);
    header.write(model.name.substring(0, 79));
    const triangleCount = 12;
    const countBuf = Buffer.alloc(4);
    countBuf.writeUInt32LE(triangleCount);
    return Buffer.concat([header, countBuf]);
  }

  generateIGES(model, options) {
    const d = model.parameters?.dimensions || {};
    const l = d.length || 100, w = d.width || 50, h = d.height || 10;

    return `                                                                        S      1
1H,,1H;,4HIGES,12H${model.name},16H${new Date().toISOString()},                                        G      1
16HAI Copilot,6HEngine,8H1.0,32,38,6,99,15,15H${model.name},1.0,1,4HINCH,32767,0.0,                  G      2
128,1,6,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,                              D      1
128,0,6,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,                             D      2
128,1,${l}.0,${w}.0,${h}.0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0;P      1
S0000001G0000002D0000001D0000002P0000001                                                                  T      1`;
  }

  generateDXF(model, options) {
    const d = model.parameters?.dimensions || {};
    const l = d.length || 100, w = d.width || 50;

    return `0
SECTION
2
HEADER
9
$ACADVER
1
AC1009
0
ENDSEC
0
SECTION
2
ENTITIES
0
LWPOLYLINE
8
0
62
7
90
4
70
1
10
0.0
20
0.0
10
${l}.0
20
0.0
10
${l}.0
20
${w}.0
10
0.0
20
${w}.0
0
ENDSEC
0
EOF`;
  }

  generateOBJ(model, options) {
    const d = model.parameters?.dimensions || {};
    const l = d.length || 100, w = d.width || 50, h = d.height || 10;

    return `# AI Copilot Generated OBJ
# ${model.name}
o ${model.name}
v 0 0 0
v ${l} 0 0
v ${l} ${w} 0
v 0 ${w} 0
v 0 0 ${h}
v ${l} 0 ${h}
v ${l} ${w} ${h}
v 0 ${w} ${h}
f 1 2 3 4
f 5 8 7 6
f 1 5 6 2
f 2 6 7 3
f 3 7 8 4
f 4 8 5 1`;
  }
}

module.exports = new ExportService();
