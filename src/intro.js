/* ---------- Einführung beim ersten Eintrag jeder Art ---------- */
var INTRO_KEY='revierbuch.intro';
var INTRO={
 kill:['Dein erster Abschuss',[
  'Trage Wildart, Geschlecht, Altersklasse und Gewicht ein. Die Wildmarke ist freiwillig.',
  'Die App prüft die Jagdzeiten und warnt vor Schonzeiten.',
  'Die Position ist die Kartenmitte oder dein Standort. Mit „Auf Karte setzen“ verschiebst du sie.',
  'Das Wetter zum Zeitpunkt wird automatisch mitgespeichert.',
  'Mit einem Konto kannst du den Eintrag mit deiner Gruppe teilen (Kästchen im Formular).']],
 sight:['Deine erste Wildsichtung',[
  'Trage Wildart, Anzahl, Geschlecht und Uhrzeit ein.',
  'Wählst du bei „Beobachtet von“ eine Kanzel, übernimmt die App deren Position.',
  'Das Wetter zum Zeitpunkt wird automatisch mitgespeichert.',
  'Sichtungen helfen später in der Statistik und lassen sich mit der Gruppe teilen.']],
 marker:['Deine erste Einrichtung',[
  'Wähle die Art: Kanzel, Bock, Futterplatz, Salzlecke, Hütte und mehr. Gib ihr einen Namen.',
  'Bei Kanzeln und Böcken trägst du die gewünschte Windrichtung mit „Windrichtung auf Karte“ ein. Beim Reservieren warnt dich die App bei mehr als 90 Grad Abweichung.',
  'Kanzeln kannst du für Ansitze reservieren, damit sich niemand in die Quere kommt.',
  'Einrichtungen lassen sich mit der Gruppe teilen.']],
 track:['Dein erster Track',[
  'Der Track zeichnet deinen Weg per GPS auf, zum Beispiel zur Nachsuche oder zum Hochsitz.',
  'Erlaube dafür den Standortzugriff und lass die App im Vordergrund geöffnet.',
  'Beende die Aufzeichnung am Ziel. Danach kannst du den Track benennen und speichern.']],
 parcel:['Deine erste Fläche',[
  'Flächen sind Felder, Wiesen oder Waldparzellen, zum Beispiel für Wildschäden.',
  'Verschiebe die Karte, bis das Fadenkreuz auf einer Ecke liegt, und tippe auf „Punkt setzen“. Auch Katasterparzellen lassen sich antippen.',
  'Zu jeder Fläche kannst du später Wildschäden mit Preis pro ar erfassen.']]
};
function introSeen(k){try{var o=JSON.parse(localStorage.getItem(INTRO_KEY)||'{}');return !!o[k]}catch(e){return true}}
function introMark(k){try{var o=JSON.parse(localStorage.getItem(INTRO_KEY)||'{}');o[k]=1;localStorage.setItem(INTRO_KEY,JSON.stringify(o))}catch(e){}}
function introReset(){try{localStorage.removeItem(INTRO_KEY)}catch(e){}}
function introShow(k,go){
  var t=INTRO[k];introMark(k);var tt=$('#toast');if(tt)tt.hidden=true;
  openSheet('<h2>'+esc(t[0])+'</h2><ul style="margin:6px 0 14px;padding-left:20px;line-height:1.5">'+t[1].map(function(x){return '<li style="margin-bottom:6px">'+esc(x)+'</li>'}).join('')+'</ul>'+
   '<div class="btnrow"><button class="btn primary" type="button" id="in-go" style="flex:2">Weiter</button><button class="btn" type="button" id="in-no" style="flex:1">Abbrechen</button></div>'+
   '<p class="hint" style="margin-top:8px">Diesen Hinweis siehst du nur beim ersten Mal. Unter „Daten“ kannst du ihn wieder einschalten.</p>');
  $('#in-go').onclick=function(){closeSheet();go()};
  $('#in-no').onclick=closeSheet;
}
var _introNe=newEntry;
newEntry=function(kind,at){
  if(INTRO[kind]&&!introSeen(kind)){introShow(kind,function(){_introNe(kind,at)});return}
  return _introNe.apply(this,arguments);
};
