const toggle = document.querySelector('input');
chrome.storage.local.get({enabled:true}).then(({enabled})=>{
  toggle.checked = enabled;
  toggle.disabled = false;
});
toggle.onchange = () => chrome.storage.local.set({enabled:toggle.checked});
