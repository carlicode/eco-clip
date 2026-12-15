"""Genera docs/arquitectura/*.drawio. Uso: python3 -I scripts/diagramas_arquitectura.py docs/arquitectura

Exportar a PNG: drawio --export --format png --scale 1.5 --border 10 --output docs/arquitectura/<n>.png docs/arquitectura/<n>.drawio
"""
import sys
from pathlib import Path
from xml.sax.saxutils import escape

OUT = Path(sys.argv[1])
OUT.mkdir(parents=True, exist_ok=True)

ICON = ("sketch=0;points=[[0,0,0],[0.25,0,0],[0.5,0,0],[0.75,0,0],[1,0,0],[0,1,0],[0.25,1,0],[0.5,1,0],[0.75,1,0],[1,1,0],"
        "[0,0.25,0],[0,0.5,0],[0,0.75,0],[1,0.25,0],[1,0.5,0],[1,0.75,0]];outlineConnect=0;fontColor=#232F3E;fillColor={fill};"
        "strokeColor=#ffffff;dashed=0;{label}html=1;fontSize=11;fontStyle=0;aspect=fixed;shape=mxgraph.aws4.resourceIcon;"
        "resIcon=mxgraph.aws4.{res};{extra}")
LABEL_BOTTOM = "verticalLabelPosition=bottom;verticalAlign=top;align=center;"
LABEL_TOP = "verticalLabelPosition=top;verticalAlign=bottom;align=center;"
REGION = ("points=[[0,0],[0.25,0],[0.5,0],[0.75,0],[1,0],[1,0.25],[1,0.5],[1,0.75],[1,1],[0.75,1],[0.5,1],[0.25,1],[0,1],[0,0.75],"
          "[0,0.5],[0,0.25]];outlineConnect=0;gradientColor=none;html=1;whiteSpace=wrap;fontSize=12;fontStyle=0;container=1;"
          "pointerEvents=0;collapsible=0;recursiveResize=0;shape=mxgraph.aws4.group;grIcon=mxgraph.aws4.group_region;"
          "strokeColor=#00A4A6;fillColor=none;verticalAlign=top;align=left;spacingLeft=30;fontColor=#147EBA;dashed=1;")
BOX = ("rounded=1;arcSize=4;whiteSpace=wrap;html=1;fillColor={bg};strokeColor={c};strokeWidth=2;dashed={d};fontSize=13;fontStyle=1;"
       "fontColor={c};verticalAlign=top;align=left;spacingLeft=10;spacingTop=4;")
TEXT = "text;html=1;whiteSpace=wrap;strokeColor=none;fillColor=none;align={a};verticalAlign=top;rounded=0;fontSize={fs};{extra}"
EDGE = ("edgeStyle=orthogonalEdgeStyle;rounded=0;orthogonalLoop=1;jettySize=auto;html=1;flowAnimation=1;strokeColor={c};"
        "strokeWidth=2;fontSize=10;fontColor={c};labelBackgroundColor=#ffffff;{extra}")

GREEN, RED, GRAY, ORANGE, BLUE, TEAL, PURPLE = "#2E7D32", "#D32F2F", "#8A8A8A", "#ED7100", "#0066CC", "#01A88D", "#8C4FFF"


class D:
    def __init__(self, name):
        self.name, self.cells = name, []

    def add(self, xml):
        self.cells.append(xml)

    def icon(self, id, label, res, fill, x, y, parent, top=False, extra=""):
        style = ICON.format(fill=fill, res=res, label=LABEL_TOP if top else LABEL_BOTTOM, extra=extra)
        self.add(f'<mxCell id="{id}" value="{escape(label, {chr(34): "&quot;"})}" style="{style}" vertex="1" parent="{parent}">'
                 f'<mxGeometry x="{x}" y="{y}" width="60" height="60" as="geometry"/></mxCell>')

    def shape(self, id, label, style, x, y, w, h, parent="1"):
        self.add(f'<mxCell id="{id}" value="{escape(label, {chr(34): "&quot;"})}" style="{style}" vertex="1" parent="{parent}">'
                 f'<mxGeometry x="{x}" y="{y}" width="{w}" height="{h}" as="geometry"/></mxCell>')

    def box(self, id, label, color, x, y, w, h, parent, dashed=1, bg="none"):
        self.shape(id, label, BOX.format(c=color, d=dashed, bg=bg), x, y, w, h, parent)

    def text(self, id, label, x, y, w, h, fs=12, align="left", extra="", parent="1"):
        self.shape(id, label, TEXT.format(a=align, fs=fs, extra=extra), x, y, w, h, parent)

    def edge(self, id, src, tgt, color, label="", points=(), extra="", parent="1", exit=None, entry=None, lx=None):
        ex = ""
        if exit:
            ex += f"exitX={exit[0]};exitY={exit[1]};exitDx=0;exitDy=0;"
        if entry:
            ex += f"entryX={entry[0]};entryY={entry[1]};entryDx=0;entryDy=0;"
        pts = "".join(f'<mxPoint x="{px}" y="{py}"/>' for px, py in points)
        pts = f'<Array as="points">{pts}</Array>' if pts else ""
        self.add(f'<mxCell id="{id}" value="{escape(label, {chr(34): "&quot;"})}" style="{EDGE.format(c=color, extra=extra + ex)}" '
                 f'edge="1" parent="{parent}" source="{src}" target="{tgt}"><mxGeometry {("x=" + chr(34) + str(lx) + chr(34) + " ") if lx is not None else ""}relative="1" as="geometry">{pts}'
                 f'</mxGeometry></mxCell>')

    def legend(self, x, y, items, boxes=()):
        self.text("legend_title", "<b>Leyenda</b>", x, y, 100, 24, fs=14)
        for i, (color, dashed, label) in enumerate(items):
            yy = y + 36 + i * 26
            self.add(f'<mxCell id="leg{i}" style="{EDGE.format(c=color, extra=("dashed=1;" if dashed else "") + "endArrow=none;endFill=0;")}" '
                     f'edge="1" parent="1"><mxGeometry relative="1" as="geometry"><mxPoint x="{x}" y="{yy}" as="sourcePoint"/>'
                     f'<mxPoint x="{x + 60}" y="{yy}" as="targetPoint"/></mxGeometry></mxCell>')
            self.text(f"leg{i}_t", label, x + 70, yy - 10, 330, 22, fs=11)
        for j, (color, dashed, label) in enumerate(boxes):
            yy = y + 36 + j * 26
            self.shape(f"legb{j}", "", BOX.format(c=color, d=dashed, bg="none"), x + 430, yy - 9, 50, 18)
            self.text(f"legb{j}_t", label, x + 490, yy - 10, 330, 22, fs=11)

    def xml(self, diagram_id):
        body = "".join(self.cells)
        return (f'<mxfile host="app.diagrams.net" agent="Claude Code" version="24.0.0"><diagram name="{escape(self.name)}" '
                f'id="{diagram_id}"><mxGraphModel dx="1800" dy="1000" grid="0" gridSize="10" guides="1" tooltips="1" connect="1" '
                f'arrows="1" fold="1" page="0" pageScale="1" pageWidth="1169" pageHeight="827" math="0" shadow="0"><root>'
                f'<mxCell id="0"/><mxCell id="1" parent="0"/>{body}</root></mxGraphModel></diagram></mxfile>')


# ---------------------------------------------------------------- estado actual
d = D("Estado actual (verificado 14-12-2026)")
RX, RY = 260, 130
d.text("title", "<b>Eco-clip · Arquitectura verificada al 14-12-2026</b>", RX, 20, 1100, 30, fs=18)
d.text("desc", "Cuenta 730335553338, us-east-1. Consultas de solo lectura con la AWS CLI 2.43.7 (<i>aws amplifygen3</i>, s3api, "
       "stepfunctions, lambda, events, cloudformation, iam, transcribe, budgets). Lo único que corre es el frontend en Amplify "
       "<i>preview</i>; el pipeline existe solo como plantilla y nunca se desplegó. Detalle en docs/estado-actual.md.",
       RX, 52, 1100, 60, fs=12)
d.shape("region", "AWS Cloud · us-east-1", REGION, RX, RY, 1260, 700)

# usuarios y equipo (fuera de la región)
d.shape("users", "Visitantes y jueces<div>(demo pública, sin login)</div>",
        "sketch=0;outlineConnect=0;fontColor=#232F3E;fillColor=#232F3E;strokeColor=none;dashed=0;verticalLabelPosition=bottom;"
        "verticalAlign=top;align=center;html=1;fontSize=11;aspect=fixed;pointerEvents=1;shape=mxgraph.aws4.users;",
        110, RY + 150, 60, 60)
d.shape("dev", "Equipo con AWS CLI<div>pruebas manuales del día 1:</div><div>S3, Transcribe, Bedrock</div>",
        "sketch=0;outlineConnect=0;fontColor=#232F3E;fillColor=#232F3E;strokeColor=none;dashed=0;verticalLabelPosition=bottom;"
        "verticalAlign=top;align=center;html=1;fontSize=11;aspect=fixed;pointerEvents=1;shape=mxgraph.aws4.client;",
        110, RY + 470, 60, 60)

# Amplify Gen 3 (verificado)
d.box("b_amp", "DESPLEGADO · AWS Amplify Gen 3 · app eco-clip", GREEN, 30, 50, 560, 290, "region", dashed=0)
d.icon("amp_prev", "AWS Amplify Hosting<div>entorno preview · Next.js 16.5.1</div><div>deploy 5vuqohww51 (8e5fbec)</div>",
       "amplify", "#DD344C", 70, 150, "b_amp")
d.icon("amp_prod", "Entorno production<div>creado, sin deploy</div>", "amplify", "#BDBDBD", 255, 150, "b_amp")
d.icon("iam_prev", "AWS IAM<div>rol preview (Scoped)</div><div>sin integraciones</div>",
       "identity_and_access_management", "#DD344C", 430, 150, "b_amp")

# Bedrock
d.box("b_bed", "VERIFICADO SOLO DESDE LA CLI", GREEN, 640, 50, 280, 290, "region", dashed=0)
d.icon("bedrock", "Amazon Bedrock<div>Nova 2 Lite y Ergo: OK</div><div>Claude y GPT: sin acceso</div>",
       "bedrock", "#01A88D", 140, 150, "b_bed", top=True)

# Recursos de apoyo
d.box("b_sup", "DESPLEGADO · recursos de apoyo (creados a mano)", GREEN, 30, 390, 400, 280, "region", dashed=0)
d.icon("s3", "Amazon S3<div>eco-clip-media-730335553338</div><div>raw/ · transcripts/ · vocab/</div><div>lifecycle: borra a los 30 días</div>",
       "s3", "#3F8624", 50, 80, "b_sup")
d.icon("transcribe", "Amazon Transcribe<div>vocabulario eco-clip-agentcore-es</div><div>3 trabajos COMPLETED</div>",
       "transcribe", "#01A88D", 270, 80, "b_sup")

# Pipeline implementado sin despliegue
d.box("b_pipe", "IMPLEMENTADO SIN DESPLIEGUE · pipeline/template.yaml", ORANGE, 470, 390, 450, 280, "region")
d.icon("evb", "Amazon EventBridge<div>eco-clip-manifest-</div><div>uploaded</div>", "eventbridge", "#BDBDBD", 30, 80, "b_pipe")
d.icon("sfn", "AWS Step Functions<div>eco-clip-pipeline</div>", "step_functions", "#BDBDBD", 180, 80, "b_pipe")
d.icon("lam_ss", "AWS Lambda<div>eco-clip-slidesync</div>", "lambda", "#BDBDBD", 330, 80, "b_pipe")

# Propuesto
d.box("b_prop", "PROPUESTO SIN IMPLEMENTACIÓN", GRAY, 960, 50, 270, 620, "region")
d.icon("lam_render", "AWS Lambda<div>render HyperFrames</div><div>(hoy: prototipo FFmpeg local)</div>",
       "lambda", "#BDBDBD", 105, 60, "b_prop")
d.icon("db", "Backend Amplify Gen 3<div>Postgres + auth</div>", "aurora", "#BDBDBD", 105, 210, "b_prop")
d.icon("budget", "AWS Budgets<div>alerta de 10 USD</div>", "budgets", "#BDBDBD", 105, 340, "b_prop")
d.text("prop_note", "También pendientes: integraciones S3 y Bedrock de Amplify, variables BEDROCK_MODEL_ID_*, "
       "skill aws-amplify del Agent Toolkit.", 20, 470, 230, 80, fs=11, parent="b_prop")

# Aristas
d.edge("e_users_amp", "users", "amp_prev", GREEN, "HTTPS 200")
d.edge("e_amp_iam", "amp_prev", "iam_prev", TEAL, "asume el rol", points=[(RX + 30 + 100, RY + 50 + 120), (RX + 30 + 460, RY + 50 + 120)],
       exit=(0.5, 0), entry=(0.5, 0))
d.edge("e_iam_bed", "iam_prev", "bedrock", RED, "bedrock:InvokeModel<div>DENEGADO (?deep=1)</div>", extra="dashed=1;")
d.edge("e_dev_s3", "dev", "s3", PURPLE, "aws s3 cp")
d.edge("e_tr_s3", "transcribe", "s3", PURPLE, "", extra="startArrow=classic;startFill=1;")
d.edge("e_evb_sfn", "evb", "sfn", GRAY, "", extra="dashed=1;")
d.edge("e_sfn_lam", "sfn", "lam_ss", GRAY, "", extra="dashed=1;")
d.edge("e_lam_bed", "lam_ss", "bedrock", GRAY, "Converse (Nova 2 Lite)", extra="dashed=1;", exit=(0.5, 0), entry=(0.5, 1))

d.legend(RX, RY + 730,
         [(GREEN, 0, "Tráfico real verificado"), (TEAL, 0, "Relación verificada en Amplify"),
          (PURPLE, 0, "Uso manual desde la CLI (pruebas del día 1)"), (RED, 1, "Llamada que falla hoy"),
          (GRAY, 1, "Flujo escrito en el código, sin desplegar")],
         boxes=[(GREEN, 0, "Desplegado y verificado"), (ORANGE, 1, "Implementado sin despliegue"),
                (GRAY, 1, "Propuesto sin implementación")])
(OUT / "estado-actual.drawio").write_text(d.xml("eco-clip-estado-actual"), encoding="utf-8")

# ---------------------------------------------------------------- objetivo
o = D("Arquitectura objetivo (MVP)")
RX, RY = 240, 140
o.text("title", "<b>Eco-clip · Arquitectura objetivo del MVP</b> (propuesta, ver docs/contracts.md)", RX, 20, 1400, 30, fs=18)
o.text("desc", "1) La speaker sube MP4 + PDF desde la web. 2) La web escribe raw/ y jobs/&lt;talkId&gt;/manifest.json en S3. "
       "3) EventBridge inicia Step Functions. 4) Transcribe saca las palabras con tiempo. 5) La Lambda de slide-sync pide la "
       "propuesta a Bedrock y el validador decide (fallback proporcional). 6) Un Map renderiza los clips con HyperFrames. "
       "7) La web lee talks/&lt;talkId&gt;.status.json y talks/&lt;talkId&gt;.json. Nada de render ni transcripción en rutas de Next.js.",
       RX, 52, 1400, 70, fs=12)
o.shape("region", "AWS Cloud · us-east-1", REGION, RX, RY, 1500, 760)

o.shape("speaker", "Speaker o equipo<div>MP4 compu + MP4 celular</div><div>+ PDF de las slides</div>",
        "sketch=0;outlineConnect=0;fontColor=#232F3E;fillColor=#232F3E;strokeColor=none;dashed=0;verticalLabelPosition=bottom;"
        "verticalAlign=top;align=center;html=1;fontSize=11;aspect=fixed;pointerEvents=1;shape=mxgraph.aws4.users;",
        90, RY + 140, 60, 60)
o.shape("youtube", "YouTube<div>experimento fuera del MVP</div><div>solo acceso autorizado</div>",
        "shape=image;verticalLabelPosition=bottom;verticalAlign=top;align=center;html=1;fontSize=11;aspect=fixed;imageAspect=0;"
        "image=https://cdn.simpleicons.org/youtube/FF0000;", 90, RY + 420, 60, 60)

# Amplify
o.box("b_amp", "AWS Amplify Gen 3 · Fernando", "#147EBA", 30, 50, 380, 680, "region")
o.icon("amp", "AWS Amplify Hosting<div>Next.js: carga, estado,</div><div>clips, mini-sitio /t/&lt;slug&gt;</div>",
       "amplify", "#DD344C", 60, 150, "b_amp")
o.icon("integ", "Integraciones S3 + Bedrock<div>rol IAM Scoped</div>", "identity_and_access_management", "#DD344C", 250, 360, "b_amp")
o.icon("db", "Backend Amplify Gen 3<div>Postgres + auth (S1)</div>", "aurora", "#C925D1", 60, 360, "b_amp")
o.text("demo", "<b>Modo demo</b>: data/*.json y public/media/ dentro del build. Funciona con el backend pausado. "
       "La web usa el backend y las integraciones; el rol Scoped solo recibe los permisos que dan las integraciones.",
       20, 560, 340, 60, fs=11, parent="b_amp")

# S3
o.box("b_s3", "Datos", "#3F8624", 440, 50, 190, 680, "region")
o.icon("s3", "Amazon S3<div>raw/ · jobs/</div><div>transcripts/</div><div>talks/ · renders/</div>",
       "s3", "#3F8624", 65, 150, "b_s3", top=True)

# Pipeline
o.box("b_pipe", "Pipeline · Matías (orquestación) + Carli (workers)", ORANGE, 660, 50, 810, 480, "region")
o.icon("evb", "Amazon EventBridge<div>Object Created en jobs/</div>", "eventbridge", "#E7157B", 40, 150, "b_pipe")
o.icon("sfn", "AWS Step Functions<div>eco-clip-pipeline</div>", "step_functions", "#E7157B", 230, 150, "b_pipe")
o.icon("transcribe", "Amazon Transcribe<div>palabras con tiempo</div><div>+ vocabulario</div>", "transcribe", "#01A88D", 230, 330, "b_pipe")
o.icon("lam_ss", "AWS Lambda<div>slide-sync</div><div>valida + fallback</div>", "lambda", "#ED7100", 450, 150, "b_pipe")
o.icon("bedrock", "Amazon Bedrock<div>modelFor(tarea)</div><div>Nova 2 Lite / Ergo / Claude</div>", "bedrock", "#01A88D", 450, 330, "b_pipe")
o.icon("lam_r", "AWS Lambda (Map)<div>render HyperFrames</div><div>1 invocación por clip</div>", "lambda", "#ED7100", 670, 150, "b_pipe")

# Operación
o.box("b_ops", "Operación y costos", GRAY, 660, 570, 810, 160, "region")
o.icon("cw", "Amazon CloudWatch<div>logs y alarma TIMED_OUT</div>", "cloudwatch_2", "#E7157B", 120, 55, "b_ops")
o.icon("budget", "AWS Budgets<div>alerta de 10 USD</div>", "budgets", "#7AA116", 380, 55, "b_ops")
o.icon("ce", "AWS Cost Explorer<div>costo medido por charla</div>", "cost_explorer", "#7AA116", 640, 55, "b_ops")

# Aristas (coordenadas absolutas para los puntos)
ax = lambda bx, x: RX + bx + x  # noqa: E731
ay = lambda by, y: RY + by + y  # noqa: E731
o.edge("e_sp_amp", "speaker", "amp", "#009900", "1. sube MP4 + PDF", entry=(0, 0.4))
o.edge("e_yt_amp", "youtube", "amp", GRAY, "embed (experimento)", extra="dashed=1;", exit=(1, 0.5),
       points=[(ax(30, 25), RY + 450), (ax(30, 25), ay(50, 195))], entry=(0, 0.75))
o.edge("e_amp_s3", "amp", "s3", "#009900", "2. raw/ + manifest", exit=(1, 0.3), entry=(0, 0.3), lx=-0.35)
o.edge("e_s3_amp", "s3", "amp", BLUE, "7. status.json + talks/*.json", exit=(0, 0.7), entry=(1, 0.7), lx=-0.3)
o.edge("e_s3_evb", "s3", "evb", ORANGE, "3. evento", exit=(1, 0.5), entry=(0, 0.5))
o.edge("e_evb_sfn", "evb", "sfn", ORANGE, "")
o.edge("e_sfn_tr", "sfn", "transcribe", ORANGE, "4. Transcribe",
       points=[(ax(660, 195), ay(50, 198)), (ax(660, 195), ay(50, 360))], exit=(0, 0.8), entry=(0, 0.5))
o.edge("e_tr_s3", "transcribe", "s3", TEAL, "transcripts/", exit=(0, 0.75),
       points=[(ax(440, 110), ay(50, 375))], entry=(0.75, 1), lx=0.2)
o.edge("e_sfn_ss", "sfn", "lam_ss", ORANGE, "5. slide-sync")
o.edge("e_ss_bed", "lam_ss", "bedrock", TEAL, "Converse", extra="startArrow=classic;startFill=1;", exit=(1, 0.8),
       points=[(ax(660, 560), ay(50, 198)), (ax(660, 560), ay(50, 360))], entry=(1, 0.5))
o.edge("e_sfn_r", "sfn", "lam_r", ORANGE, "6. Map por clip",
       points=[(ax(660, 260), ay(50, 115)), (ax(660, 700), ay(50, 115))], exit=(0.5, 0), entry=(0.5, 0))
o.edge("e_r_s3", "lam_r", "s3", BLUE, "talks/ · renders/ · status",
       points=[(ax(660, 790), ay(50, 180)), (ax(660, 790), ay(50, 455)), (ax(440, 80), ay(50, 455))],
       exit=(1, 0.5), entry=(0.25, 1))

o.legend(RX, RY + 790,
         [("#009900", 0, "Entrada de la speaker"), (ORANGE, 0, "Orquestación"), (TEAL, 0, "Llamadas internas a servicios"),
          (BLUE, 0, "Resultados de vuelta a la web"), (GRAY, 1, "Experimento u operación")],
         boxes=[("#147EBA", 1, "Área propuesta de Fernando"), (ORANGE, 1, "Área propuesta de Matías y Carli"),
                (GRAY, 1, "Transversal")])
(OUT / "objetivo.drawio").write_text(o.xml("eco-clip-objetivo"), encoding="utf-8")
print("ok")
