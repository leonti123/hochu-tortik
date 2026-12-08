/* Правки мастера для постоянной части страницы. Выполняется до app.js. */
const staticFields = {texts: [], photos: []};
(() => {
  const data = window.SITE_DATA;
  const phoneRe = /^\+7[\d\s()-]{10,}$/;
  const regions = document.querySelectorAll('header.top,main > section,footer.foot,.fab');
  [...regions].forEach((region, index) => {
    const title = region.querySelector('h2,h1')?.textContent.trim() || (region.matches('header') ? 'Шапка' : region.matches('footer') ? 'Подвал' : 'Блок ' + index);
    const walker = document.createTreeWalker(region, NodeFilter.SHOW_TEXT);
    let node, i = 0;
    while ((node = walker.nextNode())) {
      const text = node.textContent.trim();
      if (!text || phoneRe.test(text) || ['☎', 'M'].includes(text) || node.parentElement.closest('svg,script,option,.master-open,#sent,#failed,#form [type="submit"]')) continue;
      const key = 's' + index + '-' + i++;
      if (Object.hasOwn(data.texts, key)) node.textContent = data.texts[key];
      staticFields.texts.push({key, title, value: node.textContent});
    }
    [...region.querySelectorAll('img[src]')].forEach((img, j) => {
      const key = 's' + index + '-' + j;
      staticFields.photos.push({key, title, label: img.alt, value: img.getAttribute('src')});
      if (data.photos[key]) img.setAttribute('src', data.photos[key]);
    });
  });

  /* вопросы и ответы */
  const faq = document.getElementById('faq');
  for (const item of data.faq) {
    const d = document.createElement('details'), s = document.createElement('summary'), p = document.createElement('p');
    s.textContent = item.q; p.textContent = item.a; d.append(s, p); faq.append(d);
  }

  /* контакты меняются сразу во всех местах страницы */
  const was = {tel1: '+7 950 600-16-14', tel2: '+7 903 846-96-03', max: 'https://max.ru/join/_dycQ0tgBWeWT4enAVSzcnD44iV35IKcRWuvS2cTBZU', vkme: 'https://vk.me/club234014362', vk: 'https://vk.ru/club234014362', map: 'https://yandex.ru/maps/47/nizhny-novgorod/'};
  const tel = n => 'tel:+' + n.replace(/\D/g, '').replace(/^8/, '7');
  const links = [...document.querySelectorAll('a[href]')].map(a => [a, a.getAttribute('href')]);
  for (const [key, old] of Object.entries(was)) {
    const value = data.contacts[key];
    if (!value || value === old) continue;
    const phone = key.startsWith('tel');
    for (const [a, href] of links) if (href === (phone ? tel(old) : old)) a.setAttribute('href', phone ? tel(value) : value);
    if (phone) {
      const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      let node;
      while ((node = walker.nextNode())) if (node.textContent.includes(old)) node.textContent = node.textContent.replace(old, value);
    }
  }
})();
