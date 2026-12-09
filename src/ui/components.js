const paths = {
  home:'<path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
  discover:'<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>',
  stories:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4"/><path d="M12 3v2m9 7h-2M5 12H3m9 9v-2"/>',
  chat:'<path d="M21 11.5a8.5 8.5 0 0 1-9 8.5 9 9 0 0 1-4-.9L3 21l1.9-4A8.5 8.5 0 1 1 21 11.5Z"/>',
  games:'<path d="M6 11h4m-2-2v4m8-1h.01M18 10h.01"/><rect x="2" y="6" width="20" height="12" rx="4"/>',
  profile:'<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
  search:'<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>',
  bell:'<path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9m-8 12h4"/>',
  plus:'<path d="M12 5v14M5 12h14"/>',
  logout:'<path d="M10 17l5-5-5-5m5 5H3m9-9h7a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-7"/>'
};
export function icon(name,size=20){
  return '<svg class="ui-icon" width="'+size+'" height="'+size+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+(paths[name]||paths.home)+'</svg>';
}
export function brandMark(size='normal'){
  return '<span class="friendly-mark '+size+'" aria-hidden="true"><span>F</span><i>✦</i></span>';
}
export function navItem(page,label,active=false,compact=false){
  return '<button type="button" data-page="'+page+'" class="'+(active?'selected':'')+'">'+icon(page==='create'?'plus':page)+'<span>'+label+'</span></button>';
}
