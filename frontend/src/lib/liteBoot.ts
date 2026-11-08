/**
 * `<html data-lite>` ni BIRINCHI KADRDAN OLDIN qo'yadigan inline-skript (B44).
 *
 * NEGA KERAK. `LiteProvider` (lib/lite.tsx) atributni React gidratatsiyasidan KEYIN qo'yadi:
 * sust telefonda ilk kadrlarda barcha animatsiya va xiralashtirish (backdrop-blur) hali
 * yoqilgan bo'ladi, keyin birdan o'chadi — «yonib-o'chish» va ortiqcha ish. Skript <head>
 * ichida, sahifa chizilishidan oldin ishlaydi va qarorni o'zi qabul qiladi.
 *
 * QOIDA `isWeakDevice` (lib/lite.tsx) bilan AYNAN bir xil bo'lishi shart:
 *   • tirik-engil = on  → har doim yoqiladi;  off → hech qachon;
 *   • auto / yo'q → harakatni qisqartirish, trafik tejash, 2G/3G, xotira ≤ 3 GB,
 *     yadro ≤ 2, yoki yadro ≤ 4 va xotira ≤ 4 GB / noma'lum.
 * Sinxronlikni lib/__tests__/liteBoot.test.ts ushlab turadi: u skriptni sakkiz xil
 * qurilmada ishga tushirib, natijani `isWeakDevice` bilan solishtiradi.
 *
 * Skript hech narsaga bog'liq emas (modul, import yo'q) va xatoda jim qoladi:
 * localStorage yopiq bo'lsa ham sahifa buzilmaydi.
 */
export const LITE_BOOT_SCRIPT = `(function(){try{
var s=null;try{s=localStorage.getItem('tirik-engil')}catch(e){}
var on=false;
if(s==='on'){on=true}
else if(s!=='off'){
var n=navigator,c=n.connection||{},m=n.deviceMemory,k=n.hardwareConcurrency,t=c.effectiveType||'',r=false;
try{r=!!(window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches)}catch(e){}
on=r||!!c.saveData||/^(slow-2g|2g|3g)$/.test(t)||(m!==undefined&&m<=3)||(k!==undefined&&k<=2)||(k!==undefined&&k<=4&&(m===undefined||m<=4));
}
if(on)document.documentElement.setAttribute('data-lite','');
}catch(e){}})();`;
