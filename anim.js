// Animations 3D des exercices : mannequin articulé, poses clés interpolées,
// appuis (mains, pieds…) recalés à chaque image sur le sol ou l'accessoire.
(()=>{
// three et FBXLoader viennent de la même source (import map dans index.html) pour partager une seule instance
const FBX='https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/loaders/FBXLoader.js';
// personnage.glb = personnage Mixamo sans textures (35 Mo -> 5 Mo), exporté depuis le FBX
const ENV='https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/environments/RoomEnvironment.js';
const GLTF='https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/loaders/GLTFLoader.js';
// Mouvements captés Mixamo : déposer mixamo/<fichier>.fbx (sans skin) + mixamo/personnage.fbx (avec skin).
// Fichier absent => le mannequin animé à la main prend le relais.
const MIX={'Pompes':'pompes','Squat au poids du corps':'squat','Rotations de la nuque':'nuque'};
const D=Math.PI/180;

// ---------- poses (degrés) ----------
// p tangage du corps (+ = penché en avant / face au sol), sp flexion du dos, tw torsion, hd tête, hz inclinaison tête
// sh flexion épaule (+ = bras vers l'avant / le haut), sa abduction, sr rotation, el coude, se haussement d'épaules (m)
// hp flexion hanche, ha abduction, hr rotation, kn genou, an cheville (+ = pointe), wf/wz poignet
// Valeur simple = deux côtés, [gauche, droite] sinon.
const QU={p:90,sh:90,hp:90,kn:90,an:60};
const PU_T={p:80,sh:90,sa:12},PU_B={p:85,sh:8,sa:38,el:100};
const SQ_B={p:40,hp:130,kn:125,an:-35,sh:85};
const ROW_T={p:5,sh:80,sa:8,hp:12,kn:15,an:-8},ROW_B={p:0,sh:-15,sa:12,el:110,hp:12,kn:15,an:-8};
const PIKE={p:135,sh:170,sa:10,hp:100};
const BU_T={p:5,hp:[25,-25],kn:[20,80],an:[0,70],sh:10},BU_B={p:15,hp:[105,-5],kn:[90,100],an:[0,60],sh:20,el:20};
const PI_T={hp:[5,60],kn:[5,0],an:[0,10],sh:60,el:20},PI_B={p:40,hp:[130,125],kn:[125,0],an:[-35,10],sh:70};
const N9={hp:[90,0],ha:[35,85],hr:[90,0],kn:[90,90],sh:20,el:20};
const HF={hp:[90,-15],kn:[90,85],an:[0,60],sh:40,el:30};
const LU={hp:[90,-10],kn:[90,100],an:[0,-30]};
const LR={...HF,sh:[20,175],el:[30,0]},LR2={...LR,hp:[75,-30],kn:[100,85],sp:-8};
const WG={p:65,hp:[115,-5],kn:[105,10],an:[-25,50],sh:[95,95]},WG2={...WG,sh:[95,175],sa:[0,30],tw:-35};
const GK={...HF,p:8,hp:[95,-20],kn:[125,85],an:[-35,60]};
const DB={p:-90,sh:90,hp:90,kn:90};
const HANG={sa:165,sr:90,kn:30,hp:10},PTOP={sa:60,sr:90,el:135,kn:30,hp:10},CHIN={sh:170,kn:30,hp:10},CTOP={sh:20,el:140,kn:30,hp:10},BAR=[{t:'bar',at:'hand'}];
const TWO=[{t:'chair',at:'handL',h:.45,dir:-1,x:1,xo:.2},{t:'chair',at:'handR',h:.45,dir:-1,x:1,xo:-.2}];
const DIPB={p:20,sh:-45,el:90,hp:40,kn:90};
const mir=o=>{const r={};for(const k in o)r[k]=Array.isArray(o[k])?[o[k][1],o[k][0]]:o[k];return r};
const F=[['hand',0],['toe',0]];
const S={
 'Pompes inclinées (mains sur une table)':{k:[{p:50,sh:90,sa:12},{p:55,sh:10,sa:38,el:100}],c:[['hand',.75],['toe',0]],pr:[{t:'table',at:'hand',h:.75,dir:1}]},
 'Pompes sur les genoux':{k:[{p:75,sh:90,sa:12,kn:45},{p:80,sh:8,sa:38,el:100,kn:45}],c:[['hand',0],['knee',0]]},
 'Pompes':{k:[PU_T,PU_B],c:F},
 'Pompes sur poignées, amplitude max':{k:[PU_T,{...PU_B,sh:-8,el:115}],c:[['hand',.12],['toe',0]],pr:[{t:'par',at:'hand',h:.12}]},
 'Pompes diamant':{k:[{...PU_T,sa:-10},{...PU_B,sa:12}],c:F},
 'Pompes archer':{k:[{p:80,sh:90,sa:45},{p:82,sh:[10,80],sa:[50,85],el:[105,0]}],c:F},
 'Pike push-up, genoux au sol':{k:[{p:140,sh:170,sa:10,hp:95,kn:95},{p:150,sh:150,sa:20,el:80,hp:105,kn:95,hd:15}],c:[['hand',0],['knee',0]]},
 'Pike push-up':{k:[PIKE,{p:145,sh:150,sa:20,el:85,hp:110,hd:15}],c:F},
 'Pike push-up, pieds sur une chaise':{k:[{...PIKE,hp:85},{p:150,sh:150,sa:20,el:85,hp:95,hd:15}],c:[['hand',0],['toe',.45]],pr:[{t:'chair',at:'toe',h:.45,dir:-1}]},
 'Planche au mur, ventre face au mur':{k:[{p:165,sh:175},{p:165,sh:178,sp:-3}],d:2,c:[['hand',0]],pr:[{t:'wall',at:'toe',dz:-.03}]},
 'Pike surélevé profond (poignées)':{k:[{...PIKE,hp:85},{p:150,sh:145,sa:20,el:110,hp:95,hd:15}],c:[['hand',.12],['toe',.45]],pr:[{t:'par',at:'hand',h:.12},{t:'chair',at:'toe',h:.45,dir:-1}]},
 'Handstand au mur':{k:[{p:174,sh:180},{p:174,sh:178,sp:3}],d:2,c:[['hand',0]],pr:[{t:'wall',at:'toe',dz:-.03}]},
 'Rowing élastique':{k:[ROW_T,ROW_B],c:[['foot',0]],pr:[{t:'band',from:'hand',ref:'hand',off:[0,0,.9]},{t:'door',ref:'hand',off:[0,0,.9]}]},
 'Rowing élastique, pause 2 s':{k:[ROW_T,ROW_B],h:[.3,2],c:[['foot',0]],pr:[{t:'band',from:'hand',ref:'hand',off:[0,0,.9]},{t:'door',ref:'hand',off:[0,0,.9]}]},
 'Tirage sous une table, genoux pliés':{k:[{p:-60,sh:90,sa:15,hp:70,kn:100},{p:-70,sh:5,sa:40,el:100,hp:70,kn:100}],c:[['hand',.75],['foot',0]],pr:[{t:'table',at:'hand',h:.75,dir:-1}],grip:1},
 'Tirage sous une table, jambes tendues':{k:[{p:-75,sh:90,sa:15},{p:-80,sh:5,sa:40,el:100}],c:[['hand',.75],['heel',0]],pr:[{t:'table',at:'hand',h:.75,dir:-1}],grip:1},
 'Rowing élastique un bras':{k:[{...ROW_T,sh:[0,80],sa:[6,8]},{...ROW_T,p:0,sh:[0,-15],sa:[6,12],el:[0,110],tw:-15}],c:[['foot',0]],pr:[{t:'band',from:'handR',ref:'handR',off:[0,0,.9]},{t:'door',ref:'handR',off:[0,0,.9]}]},
 'Traction négative (barre)':{k:[{sa:60,sr:90,el:135,kn:30,hp:10},{sa:165,sr:90,el:0,kn:30,hp:10}],d:[4,.8],h:[.8,.5],c:[['hand',2.2]],pr:[{t:'bar',at:'hand'}]},
 'Appui sur poignées, épaules basses':{k:[{se:.05,hp:95},{se:-.01,hp:95}],d:1.2,h:.8,c:[['hand',.12],['heel',0]],pr:[{t:'par',at:'hand',h:.12}]},
 'Tuck L-sit, pieds au sol':{k:[{hp:125,kn:115},{hp:125,kn:117,se:-.01}],d:2,c:[['hand',.12],['heel',0]],pr:[{t:'par',at:'hand',h:.12}]},
 'Tuck L-sit':{k:[{p:5,hp:120,kn:140,an:30},{p:5,hp:117,kn:140,an:30,se:-.01}],d:2,c:[['hand',.12]],pr:[{t:'par',at:'hand',h:.12}]},
 'L-sit une jambe':{k:[{p:5,hp:[95,120],kn:[0,140],an:30},{p:5,hp:[92,118],kn:[0,140],an:30,se:-.01}],d:2,c:[['hand',.12]],pr:[{t:'par',at:'hand',h:.12}]},
 'L-sit':{k:[{p:5,hp:95,an:35},{p:5,hp:92,an:35,se:-.01}],d:2,c:[['hand',.12]],pr:[{t:'par',at:'hand',h:.12}]},
 'Squat au poids du corps':{k:[{sh:10},SQ_B],c:[['foot',0]]},
 'Squat, pause 3 s en bas':{k:[{sh:10},SQ_B],h:[.3,3],c:[['foot',0]]},
 'Fente bulgare (pied sur une chaise)':{k:[BU_T,BU_B],c:[['footL',0]],pr:[{t:'chair',at:'toeR',h:'auto',dir:-1,x:1}]},
 'Fente bulgare lestée (sac à dos)':{k:[BU_T,BU_B],c:[['footL',0]],pr:[{t:'chair',at:'toeR',h:'auto',dir:-1,x:1},{t:'pack'}]},
 'Pistol assisté (tenir une porte)':{k:[PI_T,PI_B],c:[['footL',0]],pr:[{t:'door',ref:'hand',off:[0,0,.08]}]},
 'Pistol squat':{k:[{...PI_T,sh:90,el:0},{...PI_B,sh:90}],c:[['footL',0]]},
 'Dips sur une chaise':{k:[{sh:-35,sa:8,hp:85,kn:85},{sh:-75,sa:15,el:95,hp:85,kn:85}],c:[['hand',.45],['heel',0]],pr:[{t:'chair',at:'hand',h:.45,dir:-1}]},
 'Gainage planche':{k:[{p:85,sh:90,el:90},{p:85,sh:90,el:90,sp:-3}],d:2,c:[['elbow',0],['toe',0]]},
 'Face pull élastique':{k:[{p:-3,sh:85,sa:5},{p:-3,sh:10,sa:85,sr:90,el:100}],c:[['foot',0]],pr:[{t:'band',from:'hand',ref:'hand',off:[0,.1,1]},{t:'door',ref:'hand',off:[0,.1,1]}]},
 'Curl élastique':{k:[{sh:5,sa:8},{sh:15,sa:8,el:140}],c:[['foot',0]],pr:[{t:'band',from:'hand',ref:'foot',off:[0,.02,.05]}]},
 'Superman':{k:[{p:90,sh:175,sa:15},{p:90,sh:185,sa:15,sp:-18,hd:-15,hp:-22}],h:[.3,1]},
 'Fentes alternées':{k:[{},LU,{},mir(LU)],c:[['foot',null]]},
 'Pont fessier':{k:[{p:-88,hp:70,kn:110,sh:5},{p:-62,hp:5,kn:95,sh:5}],h:[.3,1],c:[['back',0],['foot',0]]},
 'Mollets debout':{k:[{an:-25},{an:35}],c:[['toe',.15]],pr:[{t:'step',at:'toe'}]},
 'Hollow body':{k:[{p:-90,sp:18,hd:15,sh:165,hp:35},{p:-90,sp:14,hd:12,sh:160,hp:28}],d:2},
 'Cat-cow':{k:[{...QU,sp:-22,hd:-25},{...QU,sp:25,hd:30}],d:2,c:[['hand',0],['knee',0]]},
 '90/90 hanches (change de côté à mi-temps)':{k:[N9,{...N9,p:30,sp:10},mir(N9),{...mir(N9),p:30,sp:10}],d:1.6,h:.6},
 'Squat profond, talons au sol':{k:[{...SQ_B,sh:60,el:70,sa:20},{...SQ_B,p:38,sh:60,el:70,sa:25}],d:2,c:[['foot',0]]},
 'Étirement fléchisseurs de hanche (gauche puis droite)':{k:[HF,{...HF,hp:[75,-30],kn:[100,85]},mir(HF),mir({...HF,hp:[75,-30],kn:[100,85]})],d:1.6,h:.8,c:[['foot',null]]},
 'Rotations thoraciques à quatre pattes':{k:[{...QU,sh:[90,40],sa:[0,10],el:[0,150],tw:25},{...QU,sh:[90,40],sa:[0,90],el:[0,150],tw:-45}],d:1.5,c:[['handL',0],['knee',0]]},
 "Dislocations d'épaules à l'élastique":{k:[{sh:10,sa:35},{sh:180,sa:35},{sh:240,sa:35},{sh:180,sa:35}],d:1,c:[['foot',0]],pr:[{t:'band',from:'handL',to:'handR'}]},
 'Poignets : flexions et extensions':{k:[{...QU,sh:80},{...QU,sh:105}],d:1.3,c:[['hand',0],['knee',0]]},
 'Chien tête en bas':{k:[{...PIKE,hp:105,kn:[25,0]},{...PIKE,hp:105,kn:[0,25]}],d:1.3,c:F},
 'Rotations de la nuque':{k:[{hz:30,hd:10},{hd:35},{hz:-30,hd:10},{hd:35}],d:1.2,c:[['foot',0]]},
 'Ouverture de poitrine, bras en arrière':{k:[{sh:-5},{sh:-55,sa:-10,sp:-8,hd:-15}],h:[.3,1.2],c:[['foot',0]]},
 'Squat profond':{k:[{...SQ_B,sh:60,el:70,sa:20},{...SQ_B,p:38,sh:60,el:70,sa:25}],d:2,c:[['foot',0]]},
 'Rotations des poignets':{k:[{sh:80,el:60,wf:40},{sh:80,el:60,wz:40},{sh:80,el:60,wf:-40},{sh:80,el:60,wz:-40}],d:.6,h:0,c:[['foot',0]]},
 'Suspension active (scapular pull)':{k:[{...HANG,se:.05},{...HANG,se:-.03}],d:.8,h:[.3,.6],c:[['hand',2.2]],pr:BAR},
 'Suspension cambrée (arch hang)':{k:[{...HANG,se:-.03,sp:-15,hd:-10},{...HANG,se:-.03,sp:-17,hd:-10}],d:2,c:[['hand',2.2]],pr:BAR},
 'Traction prise serrée (chin-up)':{k:[CHIN,CTOP],c:[['hand',2.2]],pr:BAR},
 'Traction':{k:[HANG,PTOP],c:[['hand',2.2]],pr:BAR},
 'Traction lestée (sac à dos)':{k:[HANG,PTOP],c:[['hand',2.2]],pr:[...BAR,{t:'pack'}]},
 'Pompes déclinées (pieds sur une chaise)':{k:[PU_T,PU_B],c:[['hand',0],['toe',.45]],pr:[{t:'chair',at:'toe',h:.45,dir:-1}]},
 'Pompes pseudo-planche (poignées)':{k:[{p:80,sh:50,sa:10},{p:85,sh:-25,sa:15,el:105}],c:[['hand',.12],['toe',0]],pr:[{t:'par',at:'hand',h:.12}]},
 'Dips sur chaise, jambes tendues':{k:[{sh:-35,sa:8,hp:85},{sh:-75,sa:15,el:95,hp:85}],c:[['hand',.45],['heel',0]],pr:[{t:'chair',at:'hand',h:.45,dir:-1}]},
 'Dips sur chaise, pieds surélevés':{k:[{sh:-35,sa:8,hp:90},{sh:-75,sa:15,el:95,hp:90}],h:[.3,1.2],c:[['hand',.45],['heel',.45]],pr:[{t:'chair',at:'hand',h:.45,dir:-1},{t:'chair',at:'heel',h:.45,dir:1}]},
 'Appui entre deux chaises':{k:[{hp:30,kn:90,se:.04},{hp:30,kn:90,se:-.01}],d:1.2,h:.8,c:[['hand',.45]],pr:TWO},
 'Dips négatifs entre deux chaises':{k:[{hp:30,kn:90},DIPB],d:[3.5,.8],h:[.3,.5],c:[['hand',.45]],pr:TWO},
 'Dips entre deux chaises':{k:[{hp:30,kn:90},DIPB],d:1.2,h:[.3,1.2],c:[['hand',.45]],pr:TWO},
 'Pont fessier une jambe':{k:[{p:-88,hp:[70,60],kn:[110,0],sh:5},{p:-62,hp:[5,5],kn:[95,0],sh:5}],h:[.3,1],c:[['back',0],['footL',0]]},
 'Soulevé de terre une jambe':{k:[{sh:5},{p:80,hp:[80,0],kn:[15,0],an:[-10,10],sh:90}],d:1.4,h:.4,c:[['footL',0]]},
 'Glissade ischios (serviette)':{k:[{p:-60,hp:5,kn:95,sh:5},{p:-80,hp:5,kn:15,sh:5}],d:1.4,h:.3,c:[['back',0],['heel',0]]},
 'Nordic négatif (talons sous la table)':{k:[{kn:90,sh:10},{p:60,kn:30,sh:60}],d:[3,1],h:.4,c:[['knee',0]],pr:[{t:'table',at:'heel',h:.75,dir:-1}]},
 'Nordic négatif lent (5 s)':{k:[{kn:90,sh:10},{p:60,kn:30,sh:60}],d:[5,1],h:.4,c:[['knee',0]],pr:[{t:'table',at:'heel',h:.75,dir:-1}]},
 'Nordic curl':{k:[{kn:90,sh:10},{p:60,kn:30,sh:60}],d:[3,2.5],h:.4,c:[['knee',0]],pr:[{t:'table',at:'heel',h:.75,dir:-1}]},
 'Dead bug':{k:[DB,{...DB,sh:[170,90],hp:[90,20],kn:[90,0]},DB,{...DB,sh:[90,170],hp:[20,90],kn:[0,90]}],d:1,h:.3},
 'Body saw (serviette)':{k:[{p:85,sh:90,el:90},{p:85,sh:125,el:90}],d:1.3,h:.3,c:[['elbow',0],['toe',0]]},
 'Rollout à la serviette, à genoux':{k:[{p:55,sh:70,hp:55,kn:90,an:60},{p:85,sh:165,kn:90,an:60}],d:1.5,h:.4,c:[['knee',0],['hand',0]]},
 'Planche bras loin devant':{k:[{p:85,sh:140,el:60},{p:85,sh:140,el:60,sp:-3}],d:2,c:[['elbow',0],['toe',0]]},
 'Pompes scapulaires':{k:[{...PU_T,sp:8},{...PU_T,sp:-6}],d:.9,h:.3,c:F},
 'Tirage vertical élastique':{k:[{sa:160,sr:90,kn:10,hp:10,an:-5},{sa:55,sr:90,el:120,kn:10,hp:10,an:-5}],d:1.1,h:[.3,.6],c:[['foot',0]],pr:[{t:'band',from:'hand',ref:'hand',off:[0,.6,.25]}]},
 'Pallof press élastique':{k:[{sh:35,el:110,kn:15,hp:15,an:-10},{sh:90,kn:15,hp:15,an:-10}],d:1,h:[.3,1.5],c:[['foot',0]],pr:[{t:'band',from:'hand',ref:'hand',off:[1,0,0]}]},
 'Squat cossack':{k:[{ha:30,sh:10},{p:30,hp:[115,40],ha:[30,40],kn:[130,0],an:[-40,0],sh:80},{ha:30,sh:10},{p:30,hp:[40,115],ha:[40,30],kn:[0,130],an:[0,-40],sh:80}],d:1.2,h:.3,c:[['foot',null]]},
 'Hyperextension inversée (table)':{k:[{p:90,sh:178,hp:50,kn:30},{p:90,sh:178,hp:-5}],d:1.1,h:[.3,.8],grip:1,c:[['hand',.87]],pr:[{t:'table',at:'pelvis',h:.75,dir:1}]},
 'Planche latérale':{k:[{rl:-72,sa:[90,0],el:[90,0]},{rl:-72,sa:[90,0],el:[90,0],sp:-3}],d:2,c:[['elbowL',0]]},
 'Écartés élastique (pull-apart)':{k:[{sh:90},{sh:62,sa:55},{sh:5,sa:88},{sh:62,sa:55}],d:.5,h:[.2,0,.6,0],c:[['foot',0]],pr:[{t:'band',from:'handL',to:'handR'}]},
 'Rotation externe élastique':{k:[{el:[90,0],sr:[-20,0],sh:5},{el:[90,0],sr:[60,0],sh:5}],d:1,h:[.2,.5],c:[['foot',0]],pr:[{t:'band',from:'handL',ref:'handL',off:[-.7,0,0]}]},
 'Bird dog':{k:[QU,{...QU,sh:[170,90],hp:[90,0],kn:[90,0],an:[60,0]},QU,{...QU,sh:[90,170],hp:[0,90],kn:[0,90],an:[0,60]}],d:1,h:[.2,.8,.2,.8]},
 'Mollets une jambe':{k:[{an:[-25,0],kn:[0,60]},{an:[35,0],kn:[0,60]}],c:[['toeL',.15]],pr:[{t:'step',at:'toeL'}]},
 'Marche latérale élastique':{k:[{p:15,hp:30,kn:40,an:-15,ha:4},{p:15,hp:30,kn:40,an:-15,ha:[22,4]}],d:.6,h:.2,c:[['footR',null]],pr:[{t:'band',from:'kneeL',to:'kneeR'}]},
 'Extension triceps élastique':{k:[{sh:10,el:100,sa:5},{sh:5,sa:5}],d:.9,h:[.2,.5],c:[['foot',0]],pr:[{t:'band',from:'hand',ref:'hand',off:[0,.9,.25]}]},
 'Inclinaisons latérales de la nuque':{k:[{hz:35},{hz:-35}],d:1.8,h:.8,c:[['foot',0]]},
 'Rétraction du menton':{k:[{hd:-8},{hd:12}],d:.8,h:.6,c:[['foot',0]]},
 'Glissements au mur (wall slides)':{k:[{sa:80,sr:90,el:95,kn:10,hp:10,an:-5},{sa:165,sr:90,el:15,kn:10,hp:10,an:-5}],d:1.4,c:[['foot',0]],pr:[{t:'wall',at:'back',dz:-.08}]},
 "Posture de l'enfant, bras tendus":{k:[{p:105,sh:175,sa:10,hp:140,kn:155,an:70,hd:10},{p:105,sh:178,sa:10,hp:140,kn:155,an:70,hd:10,sp:5}],d:2},
 "Cercles d'épaules, mains au sol":{k:[{...QU,p:84},{...QU,rl:7},{...QU,p:96},{...QU,rl:-7}],d:.9,h:0,c:[['hand',0],['knee',0]]},
 'Cercles de coudes, mains au sol':{k:[{...QU,el:[25,0]},{...QU,el:[0,25]}],d:.9,h:.1,c:[['hand',0],['knee',0]]},
 'Chien tête en bas ↔ chien tête en haut':{k:[{...PIKE,hp:105},{p:75,sh:70,sp:-30,hd:-25,hp:-15,an:40}],d:1.6,h:.6,c:F},
 'Pont facile (table inversée)':{k:[{sh:-35,sa:8,hp:85,kn:85},{p:-85,sh:-85,sa:8,kn:90,hd:-15}],d:1.3,h:[.3,1],c:[['hand',0],['foot',0]]},
 'Fente basse et bras levé (gauche puis droite)':{k:[LR,LR2,mir(LR),mir(LR2)],d:1.6,h:.8,c:[['foot',null]]},
 "World's greatest stretch (gauche puis droite)":{k:[WG,WG2,mir(WG),{...mir(WG2),tw:35}],d:1.5,h:.6,c:[['foot',null]]},
 'Grenouille balancée':{k:[{...QU,ha:50,hp:70},{...QU,ha:50,hp:125,sh:140,p:100}],d:1.4,c:[['hand',0],['knee',0]]},
 'Papillon assis':{k:[{hp:60,ha:60,hr:70,kn:120,sh:30,el:60},{hp:60,ha:60,hr:70,kn:120,sh:45,el:60,p:25,sp:10}],d:1.8,h:.6},
 "Squat ↔ toucher d'orteils":{k:[{...SQ_B,sh:60,el:20},{p:110,hp:105,kn:10,sh:70,hd:10}],d:1.4,h:.4,c:[['foot',0]]},
 "Écart assis, buste vers l'avant":{k:[{hp:90,ha:45,an:-10,sh:80},{hp:90,ha:45,an:-10,sh:100,p:35,sp:15}],d:2,h:.8},
 'Genou au-dessus des orteils (gauche puis droite)':{k:[HF,GK,mir(HF),mir(GK)],d:1,h:.3,c:[['foot',null]]},
 'Élévations de jambes assis (compression)':{k:[{hp:90,an:30,sh:15,sa:10},{hp:105,an:35,sh:15,sa:10,p:-4}],d:.9,h:.6},
 'Cercles de chevilles':{k:[{hp:[0,45],kn:[0,70],an:[0,30]},{hp:[0,45],kn:[0,70],hr:[0,15]},{hp:[0,45],kn:[0,70],an:[0,-20]},{hp:[0,45],kn:[0,70],hr:[0,-15]}],d:.7,h:0,c:[['footL',0]]},
};

// ---------- familles de mouvement (variantes) et muscles travaillés ----------
const FAMS=[['pousser-v','Pousser vers le haut',/Pike|Handstand|Planche au mur/,'Shoulder Arm ForeArm'],
 ['pousser','Pousser',/^Pompes(?! scapulaires)/,'Spine2 Arm ForeArm'],
 ['dips','Dips',/Dips|Appui entre/,'Spine2 Arm ForeArm'],['triceps','Triceps',/triceps/,'ForeArm Arm'],
 ['tirer-v','Tirer vers le bas',/Traction|Suspension|Tirage vertical/,'Spine1 Spine2 Shoulder Arm'],
 ['tirer','Tirer',/Rowing|Tirage sous/,'Spine1 Spine2 Shoulder Arm'],
 ['epaules','Épaules',/Face pull|Écartés|Rotation externe|Pompes scapulaires|Dislocations|Glissements|Ouverture de poitrine|Posture de l'enfant/,'Shoulder Arm'],
 ['biceps','Biceps',/Curl/,'Arm'],['lsit','Compression, L-sit',/L-sit|Appui sur poignées|compression/,'Spine Hips UpLeg'],
 ['chevilles','Chevilles',/Squat profond|Genou au-dessus|chevilles/,'Leg Foot'],
 ['ischios-mob','Ischios (mobilité)',/toucher d'orteils|Écart assis/,'UpLeg Leg'],
 ['squat','Squat, fentes',/Squat|Fente bulgare|Pistol|Fentes/,'UpLeg Leg Hips'],
 ['ischios','Ischios, fessiers',/Pont fessier|Soulevé|Glissade|Nordic|Hyperextension/,'UpLeg Hips'],
 ['gainage','Gainage',/Gainage|Hollow|Dead bug|Body saw|Rollout|Planche bras|Planche latérale|Bird dog|Pallof|Superman/,'Spine Spine1 Hips'],
 ['mollets','Mollets',/Mollets/,'Leg Foot'],['fessier-moyen','Fessier moyen',/Marche latérale/,'Hips UpLeg'],
 ['cou','Cou',/nuque|menton/,'Neck Head'],['poignets','Poignets',/Poignets|poignets|Cercles d'épaules|Cercles de coudes/,'ForeArm Hand'],
 ['dos','Colonne',/Cat-cow|thoraciques|Chien tête|Pont facile/,'Spine Spine1 Spine2'],
 ['hanches','Hanches',/90\/90|fléchisseurs|Fente basse|World|Grenouille|Papillon/,'Hips UpLeg']];
const famOf=n=>{const f=FAMS.find(f=>f[2].test(n));return f?{id:f[0],label:f[1],bones:f[3]}:null};

// ---------- moteur ----------
let T,R,scene,cam,root,light,mat,pmat,bmat,propsG,bands=[],spec,anchorZ,anchorX,curName,box,t0,raf,loading,failed,frameC,frameD;
const B={},M={},SIDES=['L','R'];
const RAD={pelvis:.1,hand:.025,elbow:.045,knee:.055,heel:.02,toe:.02,foot:.02,butt:.06,back:.05,head:.11};
const dark=()=>matchMedia('(prefers-color-scheme: dark)').matches;
const COL=()=>dark()?{body:'#B9B2A8',prop:'#5E6B7A',band:'#D07A4F'}:{body:'#D3CABD',prop:'#8E9AA8',band:'#B4592F'};
const V=()=>new T.Vector3();

function init(){
 R=new T.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:location.hash==='#anims'});
 R.setPixelRatio(Math.min(devicePixelRatio,2));R.shadowMap.enabled=true;R.shadowMap.type=T.PCFSoftShadowMap;R.toneMapping=T.ACESFilmicToneMapping;R.toneMappingExposure=.92;
 R.domElement.style.cssText='width:100%;height:100%;display:block;touch-action:pan-y;cursor:grab';
 // glisser horizontalement pour tourner autour du corps, double-toucher pour revenir à la vue de départ
 let px=null;const el=R.domElement;el.addEventListener('pointerdown',e=>{px=e.clientX;el.setPointerCapture?.(e.pointerId)});
 el.addEventListener('pointermove',e=>{if(px==null)return;yawU+=(e.clientX-px)*.012;px=e.clientX});
 el.addEventListener('pointerup',()=>px=null);el.addEventListener('pointercancel',()=>px=null);el.addEventListener('dblclick',()=>yawU=0);
 scene=new T.Scene();cam=new T.PerspectiveCamera(28,1.6,.1,60);
 scene.add(new T.HemisphereLight('#ffffff','#a89c8c',1.2));
 light=new T.DirectionalLight('#fff6ea',2.4);light.castShadow=true;light.shadow.mapSize.set(2048,2048);light.shadow.bias=-.0004;light.shadow.normalBias=.02;light.shadow.radius=6;
 Object.assign(light.shadow.camera,{left:-3,right:3,top:3,bottom:-3,near:.1,far:20});scene.add(light,light.target);
 const fl=new T.Mesh(new T.PlaneGeometry(40,40),new T.ShadowMaterial({opacity:.16}));fl.rotation.x=-Math.PI/2;fl.receiveShadow=true;scene.add(fl);
 const c=COL();mat=new T.MeshStandardMaterial({color:c.body,roughness:.55});pmat=new T.MeshStandardMaterial({color:c.prop,roughness:.75});bmat=new T.MeshStandardMaterial({color:c.band,roughness:.5});
 matchMedia('(prefers-color-scheme: dark)').addEventListener('change',()=>{const c=COL();mat.color.set(c.body);pmat.color.set(c.prop);bmat.color.set(c.band)});
 build()}

function mesh(geo,m=mat){const o=new T.Mesh(geo,m);o.castShadow=true;o.receiveShadow=true;return o}
function limb(r,L){const o=mesh(new T.CapsuleGeometry(r,L,6,16));o.position.y=-L/2;return o}
function ball(r,sx=1,sy=1,sz=1){const o=mesh(new T.SphereGeometry(r,24,16));o.scale.set(sx,sy,sz);return o}
function grp(parent,x=0,y=0,z=0){const g=new T.Group();g.position.set(x,y,z);parent.add(g);return g}
function mark(parent,name,x,y,z){M[name]=grp(parent,x,y,z)}
function build(){
 root=grp(scene);
 root.add(ball(.13,1.25,.85,.9));mark(root,'butt',0,-.05,-.05);mark(root,'pelvis',0,0,0);
 B.sp1=grp(root,0,.04,0);const ab=limb(.105,.2);ab.position.y=.11;ab.scale.set(1.15,1,.85);B.sp1.add(ab);
 B.sp2=grp(B.sp1,0,.2,0);const ch=limb(.14,.16);ch.position.y=.16;ch.scale.set(1.2,1,.8);B.sp2.add(ch);mark(B.sp2,'back',0,.2,-.11);
 B.nk=grp(B.sp2,0,.36,0);const nk=limb(.045,.06);nk.position.y=.04;B.nk.add(nk);
 const hd=ball(.105,.9,1.05,1);hd.position.y=.17;B.nk.add(hd);mark(B.nk,'head',0,.17,0);
 for(const s of[0,1]){const m=s?-1:1,X=SIDES[s];
  const sh=B['sh'+X]=grp(B.sp2,m*.19,.3,0);sh.userData.y=.3;sh.rotation.order='XZY';sh.add(ball(.055),limb(.048,.3));
  const el=B['el'+X]=grp(sh,0,-.3,0);el.add(ball(.044),limb(.04,.26));mark(el,'elbow'+X,0,0,0);
  const wr=B['wr'+X]=grp(el,0,-.26,0);const hn=ball(.045,.8,1.25,.55);hn.position.y=-.05;wr.add(hn);mark(wr,'hand'+X,0,-.06,0);
  const hp=B['hp'+X]=grp(root,m*.095,-.06,0);hp.rotation.order='XZY';hp.add(limb(.07,.43));
  const kn=B['kn'+X]=grp(hp,0,-.43,0);kn.add(ball(.058),limb(.055,.42));mark(kn,'knee'+X,0,0,.02);
  const an=B['an'+X]=grp(kn,0,-.42,0);const ft=mesh(new T.CapsuleGeometry(.042,.15,6,12));ft.rotation.x=Math.PI/2;ft.position.set(0,-.045,.05);ft.scale.set(1.1,1,.8);an.add(ball(.048),ft);
  mark(an,'heel'+X,0,-.07,-.04);mark(an,'toe'+X,0,-.07,.15);mark(an,'foot'+X,0,-.08,.05)}}

const g=(p,k,s)=>{const v=p[k];return(Array.isArray(v)?v[s]:v)||0};
function apply(p){
 root.rotation.set(g(p,'p')*D,g(p,'yw')*D,g(p,'rl')*D);
 for(const b of[B.sp1,B.sp2])b.rotation.set(g(p,'sp')*D/2,g(p,'tw')*D/2,g(p,'sb')*D/2);
 B.nk.rotation.set(g(p,'hd')*D,0,g(p,'hz')*D);
 for(const s of[0,1]){const m=s?-1:1,X=SIDES[s];
  B['sh'+X].position.y=B['sh'+X].userData.y+g(p,'se');
  B['sh'+X].rotation.set(-g(p,'sh',s)*D,m*g(p,'sr',s)*D,m*g(p,'sa',s)*D);
  B['el'+X].rotation.x=-g(p,'el',s)*D;
  B['wr'+X].rotation.set(g(p,'wf',s)*D,0,m*g(p,'wz',s)*D);
  B['hp'+X].rotation.set(-g(p,'hp',s)*D,m*g(p,'hr',s)*D,m*g(p,'ha',s)*D);
  B['kn'+X].rotation.x=g(p,'kn',s)*D;B['an'+X].rotation.x=g(p,'an',s)*D}}
function lerp(a,b,t){const o={};for(const k of new Set([...Object.keys(a),...Object.keys(b)])){
 if(Array.isArray(a[k])||Array.isArray(b[k]))o[k]=[0,1].map(s=>g(a,k,s)+(g(b,k,s)-g(a,k,s))*t);else o[k]=g(a,k)+(g(b,k)-g(a,k))*t}return o}
// position d'un appui (moyenne gauche/droite si pas de côté), abaissée de l'épaisseur du membre
function E(n){const ms=M[n]?[M[n]]:[M[n+'L'],M[n+'R']],v=V();for(const m of ms)v.add(m.getWorldPosition(V()));v.divideScalar(ms.length);v.y-=RAD[n.replace(/[LR]$/,'')];return v}
function solve(p){
 apply(p);root.position.set(0,0,0);root.updateMatrixWorld(true);
 const c=spec.c||[];
 if(c.length>1&&c[1][1]!=null){// deux appuis : on cherche l'inclinaison qui pose les deux à la bonne hauteur
  const b0=root.rotation.x,f=d=>{root.rotation.x=b0+d;root.updateMatrixWorld(true);return(E(c[0][0]).y-c[0][1])-(E(c[1][0]).y-c[1][1])};
  let best=null,a=-1.4,fa=f(a);
  for(let i=1;i<=28;i++){const d=-1.4+i*.1,fd=f(d);if(fa*fd<=0&&(!best||Math.abs(d-.05)<Math.abs(best[1]-.05)))best=[a,d,fa];a=d;fa=fd}
  if(best){let[lo,hi,flo]=best;for(let i=0;i<18;i++){const mid=(lo+hi)/2,fm=f(mid);if(flo*fm<=0)hi=mid;else{lo=mid;flo=fm}}f((lo+hi)/2)}else f(0)}
 let y;
 if(c.length&&c[0][1]!=null)y=c[0][1]-E(c[0][0]).y;
 else{y=1e9;for(const n in M){const w=M[n].getWorldPosition(V()).y-RAD[n.replace(/[LR]$/,'')];if(w<y)y=w}y=-y}
 root.position.y=y;
 if(c.length){const e=E(c[0][0]);if(anchorZ==null){anchorZ=e.z;anchorX=e.x}root.position.z=anchorZ-e.z;root.position.x=anchorX-e.x}
 root.updateMatrixWorld(true)}

function props(){
 if(propsG){scene.remove(propsG);propsG.traverse(o=>o.geometry?.dispose())}
 propsG=grp(scene);bands=[];
 const bx=(w,h,d,x,y,z)=>{const o=mesh(new T.BoxGeometry(w,h,d),pmat);o.position.set(x,y,z);propsG.add(o);return o};
 for(const q of spec.pr||[]){const a=q.at?E(q.at):null;
  if(q.t==='table'){const z0=a.z-q.dir*.04,z1=z0+q.dir*1.1;bx(1,.04,1.1,0,q.h-.02,(z0+z1)/2);for(const x of[-.45,.45])for(const z of[z0+q.dir*.06,z1-q.dir*.06])bx(.04,q.h-.04,.04,x,(q.h-.04)/2,z)}
  if(q.t==='chair'){const h=q.h==='auto'?a.y:q.h,x=q.x?a.x+(q.xo||0):0,z0=a.z-q.dir*.06,z1=z0+q.dir*.45;bx(.45,.04,.45,x,h-.02,(z0+z1)/2);
   for(const dx of[-.2,.2])for(const z of[z0+q.dir*.03,z1-q.dir*.03])bx(.03,h-.04,.03,x+dx,(h-.04)/2,z);bx(.45,.42,.03,x,h+.21,z1-q.dir*.015)}
  if(q.t==='par')for(const X of SIDES){const hx=M['hand'+X].getWorldPosition(V()).x,c=mesh(new T.CylinderGeometry(.017,.017,.32,16),pmat);
   c.rotation.x=Math.PI/2;c.position.set(hx,q.h-.017,a.z);propsG.add(c);for(const dz of[-.13,.13])bx(.04,q.h-.03,.05,hx,(q.h-.03)/2,a.z+dz)}
  if(q.t==='wall'){const z=a.z+q.dz;bx(3,2.8,.06,-.6,1.4,z+Math.sign(q.dz)*.03)}
  if(q.t==='bar'){const y=a.y+.04,c=mesh(new T.CylinderGeometry(.016,.016,1.5,16),pmat);c.rotation.z=Math.PI/2;c.position.set(0,y,a.z);propsG.add(c);for(const x of[-.75,.75])bx(.05,y+.03,.05,x,(y+.03)/2,a.z)}
  if(q.t==='step')bx(.6,.15,.36,0,.075,a.z+.06);
  if(q.t==='door'){const A=E(q.ref).add(new T.Vector3(...q.off));bx(.9,2.05,.045,.25,1.025,A.z+.04);const k=ball(.025);k.material=pmat;k.position.copy(A);propsG.add(k)}
  if(q.t==='pack'){const o=mesh(new T.BoxGeometry(.26,.32,.13),pmat);o.position.set(0,.16,-.2);B.sp2.add(o);propsG.userData.pack=o}
  if(q.t==='band'){const ends=q.to?[[q.from,q.to]]:(q.from==='hand'?['handL','handR']:[q.from]).map(f=>[f,null]);
   const A=q.ref?E(q.ref).add(new T.Vector3(...q.off)):null;
   for(const[f,t]of ends){const m=mesh(new T.CylinderGeometry(.008,.008,1,8),bmat);propsG.add(m);bands.push({m,f,t,A})}}}}
const UP=[0,1,0];
function updBands(){for(const b of bands){const p1=M[b.f].getWorldPosition(V()),p2=b.t?M[b.t].getWorldPosition(V()):b.A,d=V().subVectors(p2,p1),L=d.length();
 b.m.position.copy(p1).addScaledVector(d,.5);b.m.scale.set(1,L,1);b.m.quaternion.setFromUnitVectors(V().set(...UP),d.normalize())}}

function frameCam(){// cadre le mouvement entier, caméra 3/4 côté opposé au mur / à la porte
 const bb=new T.Box3();for(const p of spec.k){solve(p);for(const n in M)bb.expandByPoint(M[n].getWorldPosition(V()))}
 let zs=1;if((spec.pr||[]).some(q=>q.t==='wall'||q.t==='door')){const p=propsG.children.find(o=>o.geometry?.parameters?.height>=2);if(p&&p.position.z>bb.getCenter(V()).z)zs=-1}
 fitCam(bb,zs)}
function fitCam(bb,zs){
 bb.expandByScalar(.22);frameC=bb.getCenter(V());const sz=bb.getSize(V());
 const t=Math.tan(14*D);frameD=Math.max(sz.y/(2*t),sz.z/(2*t*cam.aspect))*.88+sz.x*.3;frameD=Math.max(frameD,1.9);frameC.zs=zs;
 light.position.set(frameC.x+1.5,frameC.y+4,frameC.z+2*zs);light.target.position.copy(frameC)}
let SPD=1,tA=0,lastNow=0,yawU=0,bodyMat,colAttr=[];
function camAt(t){const a=Math.sin(t*.3)*.12+yawU,dir=V().set(Math.cos(a),.3,frameC.zs*.55+Math.sin(a)*.4).normalize();cam.position.copy(frameC).addScaledVector(dir,frameD);cam.lookAt(frameC)}

let segs,total,flow,freeArms;
function overlap(p,t){const q=poseAt(Math.max(0,t-.07));p.hd=g(q,'hd')+(g(p,'hd')-g(poseAt(t),'hd'));
 if(freeArms)for(const k of['sh','sa','sr','el'])if(k in q||k in p)p[k]=q[k]??0;return p}
function setup(name){spec=S[name];curName=name;anchorZ=anchorX=null;
 if(propsG?.userData.pack)B.sp2.remove(propsG.userData.pack);
 solve(spec.k[0]);props();
 const n=spec.k.length,arr=(v,d)=>Array.from({length:n},(_,i)=>Array.isArray(v)?v[i]:(v??d));
 const hs=arr(spec.h,.3),ds=arr(spec.d??(n===2?(/Rowing|Tirage|Face pull|Curl|Traction|Écartés|Rotation externe|Suspension/.test(name)?[1,1.7]:[1.7,1]):1.1),1.1);segs=spec.k.map((_,i)=>[hs[i],ds[i]]);total=segs.reduce((a,[h,d])=>a+h+d,0);flow=n>2&&hs.every(h=>h<.05);freeArms=!(spec.c||[]).some(([c])=>/^(hand|elbow)/.test(c))&&!(spec.pr||[]).some(q=>q.t==='band')}
const ease=t=>t*t*t*(t*(t*6-15)+10); // smootherstep : vitesse et accélération nulles aux extrémités
// Catmull-Rom : passe par chaque pose clé sans s'y arrêter (cercles, enchaînements)
function cr(a,b,c,d,t){const o={},f=(p0,p1,p2,p3)=>.5*(2*p1+(-p0+p2)*t+(2*p0-5*p1+4*p2-p3)*t*t+(-p0+3*p1-3*p2+p3)*t*t*t);
 for(const k of new Set([a,b,c,d].flatMap(Object.keys)))o[k]=[a,b,c,d].some(x=>Array.isArray(x[k]))?[0,1].map(i=>f(g(a,k,i),g(b,k,i),g(c,k,i),g(d,k,i))):f(g(a,k),g(b,k),g(c,k),g(d,k));return o}
const live=(p,t)=>{const b=Math.sin(t*1.7);return{...p,sp:g(p,'sp')+1.2*b,se:g(p,'se')+.004*b,hd:g(p,'hd')-.6*b}}; // respiration
function poseAt(t){let r=t%total;const K=spec.k,n=K.length;for(let i=0;i<n;i++){const[h,d]=segs[i];if(r<h)return K[i];r-=h;
 if(r<d)return flow?cr(K[(i+n-1)%n],K[i],K[(i+1)%n],K[(i+2)%n],r/d):lerp(K[i],K[(i+1)%n],ease(r/d));r-=d}return K[0]}
function draw(t){if(last)mixer.setTime(t%last.duration);else{solve(overlap(live(poseAt(t),t),t));updBands();if(body)retarget()}camAt(t);R.render(scene,cam)}
// temps accumulé : le ralenti ne fait pas sauter l'animation
function loop(now){raf=null;if(!R.domElement.isConnected||document.hidden){lastNow=0;return}tA+=lastNow?Math.min(.1,(now-lastNow)/1000)*SPD:0;lastNow=now;draw(tA);raf=requestAnimationFrame(loop)}
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&R?.domElement.isConnected&&!raf)raf=requestAnimationFrame(loop)});

async function ready(){if(!T&&!failed){loading=loading||import('three').then(async m=>{T=m;init();
  try{const{RoomEnvironment}=await import(ENV),pm=new T.PMREMGenerator(R);scene.environment=pm.fromScene(new RoomEnvironment(),.04).texture;scene.environmentIntensity=.35}catch{}}).catch(()=>{failed=true});await loading}return !failed}
// ---------- Mixamo ----------
// Le personnage Mixamo sert de corps pour TOUS les exercices :
// - mouvement capté (MIX) quand il existe ;
// - sinon les poses du mannequin sont recopiées os par os sur son squelette.
let fbx,chr,mixer,clips={},miss=new Set(),last,body=false,BM={},C={},bindPose=[],PAR={},FLAT={},FING=[],flat=false,grip=false;
const QI=()=>new T.Quaternion();
const loadFBX=async f=>{fbx=fbx||new(await import(FBX)).FBXLoader();return fbx.loadAsync('mixamo/'+f+'.fbx')};
const MAPS=[['Hips','root'],['Spine','sp1'],['Spine1','sp1'],['Spine2','sp2'],['Neck','nk'],['Head','nk'],
 ...SIDES.flatMap(X=>{const n=X==='L'?'Left':'Right';return[[n+'Shoulder','sp2'],[n+'Arm','sh'+X],[n+'ForeArm','el'+X],[n+'Hand','wr'+X],[n+'UpLeg','hp'+X],[n+'Leg','kn'+X],[n+'Foot','an'+X]]})];
const seg=s=>s==='root'?root:B[s];
function findBone(n){let r;chr.traverse(o=>{if(!r&&o.isBone&&o.name.replace(/^mixamorig\d*:?/,'')===n)r=o});return r}
async function loadChar(){
 if(chr!==undefined)return chr;chr=null;
 try{const c=(await new(await import(GLTF)).GLTFLoader().loadAsync('mixamo/personnage.glb')).scene;c.scale.setScalar(.01);bodyMat=new T.MeshStandardMaterial({color:'#ffffff',vertexColors:true,roughness:.55});
  c.traverse(o=>{if(o.isMesh){o.material=o.isSkinnedMesh?bodyMat:mat;o.castShadow=true;o.frustumCulled=false;
   if(o.isSkinnedMesh){const n=o.geometry.attributes.position.count,a=new T.BufferAttribute(new Float32Array(n*3),3);o.geometry.setAttribute('color',a);
    colAttr.push([a,o.geometry.attributes.skinIndex,o.geometry.attributes.skinWeight,o.skeleton.bones.map(b=>b.name.replace(/^mixamorig\d*:?/,''))])}}});
  scene.add(c);c.updateMatrixWorld(true);chr=c;mixer=new T.AnimationMixer(c);
  for(const[n]of MAPS)if(!(BM[n]=findBone(n)))throw n;
  for(const[n]of MAPS)PAR[n]=Object.keys(BM).find(m=>BM[m]===BM[n].parent);
  // doigts repliés (prise) : rotation autour de Z dans la T-pose, vers la paume tournée vers le bas
  c.traverse(o=>{const m=o.isBone&&o.name.replace(/^mixamorig\d*:?/,'').match(/^(Left|Right)Hand(Index|Middle|Ring|Pinky)[123]$/);if(!m)return;
   const pw=o.parent.getWorldQuaternion(QI()),D=QI().setFromAxisAngle(new T.Vector3(0,0,1),m[1]==='Left'?-.9:.9);
   FING.push([o,pw.clone().invert().multiply(D).multiply(pw).multiply(o.quaternion),o.quaternion.clone()])});
  c.traverse(o=>{if(o.isBone)bindPose.push([o,o.position.clone(),o.quaternion.clone()])});
  calib();body=true}catch(e){console.warn('Mixamo indisponible',e);if(chr)chr.visible=false}
 return chr}
// Recale les longueurs du mannequin sur celles du personnage puis mémorise l'écart d'orientation en T-pose
function calib(){
 const W=n=>BM[n].getWorldPosition(V()),d=(a,b)=>W(b).sub(W(a));
 B.sp1.position.y=d('Hips','Spine').y;B.sp2.position.y=d('Spine','Spine2').y;B.nk.position.y=d('Spine2','Neck').y;M.head.position.y=d('Neck','Head').y+.08;
 for(const X of SIDES){const n=X==='L'?'Left':'Right',sh=d('Spine2',n+'Arm'),hp=d('Hips',n+'UpLeg');
  B['sh'+X].position.copy(sh);B['sh'+X].userData.y=sh.y;
  B['el'+X].position.y=-d(n+'Arm',n+'ForeArm').length();B['wr'+X].position.y=-d(n+'ForeArm',n+'Hand').length();
  B['hp'+X].position.copy(hp);B['kn'+X].position.y=-d(n+'UpLeg',n+'Leg').length();B['an'+X].position.y=-d(n+'Leg',n+'Foot').length();
  const fy=-W(n+'Foot').y+RAD.foot,te=findBone(n+'Toe_End')||findBone(n+'ToeBase'),tz=te.getWorldPosition(V()).z-W(n+'Foot').z;
  M['heel'+X].position.set(0,fy,-.05);M['toe'+X].position.set(0,fy,tz);M['foot'+X].position.set(0,fy,tz*.4)}
 apply({sa:90});root.position.set(0,0,0);root.updateMatrixWorld(true);
 for(const[n,s]of MAPS)C[n]=srcQ(n,s).invert().multiply(BM[n].getWorldQuaternion(QI()));
 // mains à plat, doigts vers l'avant : T-pose (paume en bas) tournée de 90° autour de la verticale
 FLAT.LeftHand=QI().setFromAxisAngle(new T.Vector3(0,1,0),-Math.PI/2).multiply(BM.LeftHand.getWorldQuaternion(QI()));
 FLAT.RightHand=QI().setFromAxisAngle(new T.Vector3(0,1,0),Math.PI/2).multiply(BM.RightHand.getWorldQuaternion(QI()))}
function srcQ(n,s){const q=seg(s).getWorldQuaternion(QI());
 if(n==='Spine1')return q.slerp(B.sp2.getWorldQuaternion(QI()),.5);
 if(n.endsWith('Shoulder')){const rel=q.clone().invert().multiply(B['sh'+n[0]].getWorldQuaternion(QI()));return q.multiply(QI().slerp(rel,.15))}
 return q}
// Une seule passe : orientations monde calculées en chaîne, une seule mise à jour des matrices à la fin
function retarget(){const W={},bq=BM.Hips.parent.getWorldQuaternion(QI());
 for(const[n,s]of MAPS){const w=flat&&FLAT[n]?FLAT[n].clone():srcQ(n,s).multiply(C[n]);BM[n].quaternion.copy((PAR[n]?W[PAR[n]]:bq).clone().invert().multiply(w));W[n]=w}
 for(const[f,cq,bl]of FING)f.quaternion.copy(grip?cq:bl);
 BM.Hips.position.copy(BM.Hips.parent.worldToLocal(root.getWorldPosition(V())));chr.updateMatrixWorld(true)}
function restBind(){mixer.stopAllAction();for(const[o,p,q]of bindPose){o.position.copy(p);o.quaternion.copy(q)}}
async function mixClip(name){const f=MIX[name];if(!f||miss.has(f)||!body)return null;
 try{return clips[f]=clips[f]||(await loadFBX(f)).animations.reduce((a,b)=>b.duration>a.duration?b:a)}catch{miss.add(f);return null}}
// Colore les zones travaillées (poids de peau des os concernés) dans la couleur d'accent
function muscles(name){if(!colAttr.length)return;const f=famOf(name),want=new Set((f?f.bones:'').split(' ').filter(Boolean).flatMap(b=>/^(Spine|Hips|Neck|Head)/.test(b)?[b]:['Left'+b,'Right'+b])),
 base=new T.Color(COL().body),acc=new T.Color(dark()?'#D07A4F':'#C8663A'),c=new T.Color();
 for(const[a,si,sw,names]of colAttr){const hit=names.map(n=>want.has(n));for(let i=0;i<a.count;i++){let w=0;for(let j=0;j<4;j++)if(hit[si.getComponent(i,j)])w+=sw.getComponent(i,j);
  c.copy(base).lerp(acc,Math.min(1,w)*.75);a.setXYZ(i,c.r,c.g,c.b)}a.needsUpdate=true}}
function useMix(clip){root.visible=false;if(propsG){scene.remove(propsG);propsG=null}bands=[];chr.visible=true;restBind();const a=mixer.clipAction(clip);a.play();
 const bb=new T.Box3();for(let t=0;t<clip.duration;t+=clip.duration/8){mixer.setTime(t);chr.updateMatrixWorld(true);chr.traverse(o=>{if(o.isBone)bb.expandByPoint(o.getWorldPosition(V()))})}
 mixer.setTime(0);fitCam(bb,1);muscles(curName)}
function useProc(name){if(chr){chr.visible=body;if(body)restBind()}root.visible=!body;
 const sp=S[name],pr=(sp.pr||[]).map(q=>q.t);grip=!!sp.grip||pr.some(t=>t==='band'||t==='bar'||t==='par');
 flat=!grip&&(sp.c||[]).some(([n,h])=>/^hand/.test(n)&&h!=null&&h<.8);
 for(const X of SIDES)M['hand'+X].position.y=flat?-.025:-.06; // main à plat : le poignet descend près du sol
 setup(name);frameCam();if(body)muscles(name);trail()}
// Trace sur un cycle le trajet de la main, du pied, de la tête ou du bassin qui bouge le plus
function trail(){if(!propsG)return;const C=['handL','handR','footL','footR','head','pelvis'],pts=Object.fromEntries(C.map(c=>[c,[]]));
 for(let i=0;i<=40;i++){solve(poseAt(total*i/40));for(const c of C)pts[c].push(M[c].getWorldPosition(V()))}
 const len=a=>a.reduce((s,p,i)=>i?s+p.distanceTo(a[i-1]):0,0),best=C.reduce((b,c)=>len(pts[c])>len(pts[b])?c:b,C[0]);
 if(len(pts[best])<.2)return;const g=new T.BufferGeometry().setFromPoints(pts[best]);
 propsG.add(new T.Line(g,new T.LineBasicMaterial({color:dark()?'#D07A4F':'#C8663A',transparent:true,opacity:.6})))}

async function mount(el,name){
 if(!S[name]||!await ready()||!el.isConnected){el.classList.add('off');return}
 box=el;el.appendChild(R.domElement);const w=el.clientWidth||300,h=el.clientHeight||200;R.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix();
 if(name!==curName){curName=name;tA=0;yawU=0;await loadChar();last=await mixClip(name);if(curName!==name)return;
  if(last)useMix(last);else useProc(name)}
 else if(!last)frameCam();
 if(!raf)raf=requestAnimationFrame(loop)}
// planche contact (vérification) : index.html#anims
async function sheet(el){if(!await ready())return;await loadChar();last=null;R.setSize(240,150,false);cam.aspect=1.6;cam.updateProjectionMatrix();
 for(const name of Object.keys(S)){useProc(name);const row=document.createElement('div');row.style.cssText='display:flex;gap:4px;align-items:center;margin:4px 0;font:11px sans-serif';
  for(const p of spec.k){solve(p);updBands();if(body)retarget();camAt(0);R.render(scene,cam);const i=new Image();i.src=R.domElement.toDataURL();i.width=240;row.appendChild(i)}
  row.append(name);el.appendChild(row)}}
window.Anim={mount,sheet,names:Object.keys(S),famOf,toggleSlow:()=>{SPD=SPD<1?1:.4;return SPD<1}};
})();
