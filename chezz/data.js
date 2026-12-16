/* Datos compartidos por la app del cliente y el panel admin. */
/* ======= CONFIGURACIÓN DEL NEGOCIO ======= */
const BASE_CFG = {WHATSAPP:"526441926445", ENVIO:25, ABRE:13, CIERRA:23};
const CFG = Object.assign({}, BASE_CFG, JSON.parse(localStorage.getItem("chezz.config")||"{}"));
const WHATSAPP = CFG.WHATSAPP;      // el número base está en BASE_CFG (52 + 10 dígitos); el panel admin lo puede cambiar
const ENVIO = +CFG.ENVIO;                     // costo de envío a domicilio
const COMBO_EXTRA = 35;               // la orden sola → combo (+papas a la francesa + refresco)
const GAJO_EXTRA = 20;                // cambiar papas a la francesa por papas gajo
const DIARIO = 99;                    // precio del combo del día
const HORARIO = {abre: +CFG.ABRE, cierra: +CFG.CIERRA}; // 1:00 pm – 11:00 pm

/* ======= MENÚ (tomado del menú de la sucursal) ======= */
const ROOT = (document.currentScript && document.currentScript.src.replace(/data\.js.*$/,"")) || "./";
const IMG = {burger:ROOT+"img/burger.jpg", wings:ROOT+"img/wings.jpg", boneless:ROOT+"img/boneless.jpg", gajo:ROOT+"img/gajo.jpg"};
const MENU = [
  {cat:"Hamburguesas de res", sub:"Todas incluyen papas a la francesa en combo. Cámbialas a papas gajo por solo $20 más.", items:[
    {id:"chezz",   n:"Chezz Burger",      p:105, d:"La clásica de la casa: carne a la parrilla, queso, lechuga, jitomate y cebolla morada.", tag:"La original"},
    {id:"super",   n:"Super Chezz",       p:135, d:"Doble carne, doble queso. Para el hambre en serio.", tag:"🔥 Más pedida"},
    {id:"guac",    n:"Guacamole",         p:125, d:"Con guacamole fresco y todo lo de la clásica."},
    {id:"tocino",  n:"Tocino",            p:120, d:"Tocino crujiente y queso derretido."},
    {id:"guactoc", n:"Guacamole Tocino",  p:140, d:"Lo mejor de las dos: guacamole + tocino."},
    {id:"blue",    n:"Blue Cheese",       p:124, d:"Con aderezo de queso azul."},
    {id:"pepp",    n:"Pepperoni",         p:115, d:"Con pepperoni y queso gratinado."},
    {id:"bbq",     n:"BBQ",               p:124, d:"Bañada en salsa BBQ ahumada."},
    {id:"buffalo", n:"Buffalo Ranch",     p:115, d:"Salsa búfalo picosita con aderezo ranch."},
    {id:"pastor",  n:"Al Pastor",         p:135, d:"Carne al pastor con piña. Mexicana de corazón.", tag:"Sabor de aquí"},
    {id:"champ",   n:"Champiñón",         p:120, d:"Champiñones salteados y queso."},
    {id:"hawai",   n:"Hawaiana Burger",   p:115, d:"Con piña y jamón."},
  ]},
  {cat:"Chicken", sub:"Pechuga empanizada, crujiente por fuera y jugosa por dentro.", items:[
    {id:"chick",    n:"Chicken Burger",     p:115, d:"Pechuga crujiente, lechuga y aderezo."},
    {id:"chickguac",n:"Chicken Guacamole",  p:135, d:"Pechuga crujiente con guacamole."},
    {id:"chicktoc", n:"Chicken Tocino",     p:120, d:"Pechuga crujiente con tocino."},
    {id:"spicy",    n:"Spicy Chicken",      p:125, d:"Pechuga picante para los valientes.", tag:"🌶️ Picante"},
  ]},
  {cat:"Alitas y Boneless", sub:"Con zanahoria, apio y aderezo.", items:[
    {id:"wings",    n:"Hot Wings",   p:119, d:"Alitas bañadas en salsa, con zanahoria, apio y aderezo.", img:"wings", simple:true, tag:"🔥 Hot"},
    {id:"boneless", n:"Boneless",    p:97,  d:"Trozos de pechuga sin hueso bañados en salsa, con verduras y aderezo.", img:"boneless", simple:true},
  ]},
  {cat:"Complementos", sub:"", items:[
    {id:"gajo",     n:"Papas Gajo",          p:55, d:"Papas gajo doraditas con queso amarillo.", img:"gajo", simple:true},
    {id:"francesa", n:"Papas a la francesa", p:40, d:"Las de siempre, recién hechas.", e:"🍟", simple:true},
    {id:"aros",     n:"Aros de cebolla",     p:65, d:"Crujientes y dorados.", e:"🧅", simple:true},
    {id:"nuggets",  n:"Chicken Nuggets",     p:70, d:"Ideales para los peques (y los no tan peques).", e:"🍗", simple:true},
  ]},
  {cat:"Bebidas", sub:"", items:[
    {id:"refresco", n:"Refresco",     p:25, d:"Mediano $25 · Grande $28.", e:"🥤", simple:true, sizes:[["Mediano",25],["Grande",28]]},
    {id:"te",       n:"Té helado",    p:25, d:"Bien frío.", e:"🧋", simple:true},
    {id:"agua",     n:"Agua natural", p:20, d:"", e:"💧", simple:true},
  ]},
  {cat:"Aderezos y salsas", sub:"Porción de 2 oz.", items:[
    {id:"sbuf",  n:"Salsa Buffalo",  p:8, d:"2 oz", e:"🌶️", simple:true},
    {id:"ranch", n:"Aderezo Ranch",  p:8, d:"2 oz", e:"🥛", simple:true},
    {id:"sbbq",  n:"Aderezo BBQ",    p:8, d:"2 oz", e:"🍯", simple:true},
    {id:"queso", n:"Queso Amarillo", p:7, d:"2 oz", e:"🧀", simple:true},
  ]},
];
const BYID = {}; MENU.forEach(c=>c.items.forEach(i=>{ i.base=i.p; BYID[i.id]=i; }));
// Cambios hechos desde el panel admin: {id:{p:precio, off:true}}
const OVR = JSON.parse(localStorage.getItem("chezz.menu")||"{}");
Object.entries(OVR).forEach(([id,o])=>{ const it=BYID[id]; if(!it) return; if(o.p>0) it.p=+o.p; it.off=!!o.off; });
BYID.phily = {id:"phily", n:"Phily", p:0, d:"Estilo Philly: carne, cebolla, pimiento y queso.", onlyDaily:true};

// 0=Domingo ... 6=Sábado. Chezz Burger aplica todos los días.
const DAILY = {1:["spicy","pepp","guactoc"],2:["bbq","tocino","phily"],3:["blue","buffalo","chickguac"],4:["guac","champ"],5:["pastor","chick"]};
const DAYS = ["Dom","Lun","Mar","Mié","Jue","Vie","Sáb"];
const DAYS_L = ["domingo","lunes","martes","miércoles","jueves","viernes","sábado"];
const REFRESCOS = ["Coca-Cola","Coca-Cola Sin Azúcar","Sprite","Fanta","Manzanita","Té helado"];
const EXTRAS = [["sbuf","Salsa Buffalo 2oz",8],["ranch","Aderezo Ranch 2oz",8],["sbbq","Aderezo BBQ 2oz",8],["queso","Queso Amarillo 2oz",7]];

