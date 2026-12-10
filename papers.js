const sourceUrl = 'https://odakyildiz.com/papers.html';
const paperList = document.querySelector('#paper-list');
const status = document.querySelector('#papers-status');

// Author spellings used for members and former Imperial group members.
// Deniz's name alone would match almost the entire source bibliography.
const groupAuthors = new Set([
  'alex glyn davies', 'a glyn davies',
  'arnaud vadeboncoeur', 'a vadeboncoeur',
  'matthew bentham', 'm bentham',
  'paula cordero encinar', 'p cordero encinar', 'p c encinar',
  'james cuin', 'j cuin',
  'emily ehrhardt', 'e ehrhardt',
  'joanna marks', 'j marks',
  'paul f valsecchi oliva', 'p f valsecchi oliva', 'p f v oliva',
  'tim wang', 'tim y j wang', 't y j wang',
  'matthew young', 'm young', 'j m young',
  'jackie zhang', 'jiechen zhang', 'j j zhang',
  'mengqi chen', 'm chen',
  'lorenzo di giura del balzo di presenzano', 'l di giura del balzo di presenzano',
  'alisa klymchuk', 'a klymchuk',
  'luna piaraly', 'l piaraly',
  'rafael athanasiades', 'r athanasiades',
  'adam rozzio', 'a rozzio',
  'fabian gonzalez', 'f gonzalez', 'o f gonzalez h',
  'carlos cardoso correia perello', 'c a c c perello',
]);

function hasGroupAuthor(entry) {
  const title = entry.querySelector('i');
  if (!title) return false;

  // Read the author line between the italicized title and the venue or links.
  let authorLine = '';
  for (let node = title.nextSibling; node && !['B', 'STRONG', 'BR'].includes(node.nodeName); node = node.nextSibling) {
    authorLine += node.textContent;
    if (authorLine.includes('[')) break;
  }

  return authorLine.split('[')[0].split(/,|;|\band\b/).some((name) => {
    const normalized = name.normalize('NFKD').replace(/\p{M}/gu, '')
      .toLowerCase().replace(/[^a-z]+/g, ' ').trim();
    return groupAuthors.has(normalized);
  });
}

function copyCitation(node, target) {
  for (const child of node.childNodes) {
    if (child.nodeType === Node.TEXT_NODE) {
      target.append(child.textContent.replaceAll('$\\Phi$', 'Φ'));
    } else if (['I', 'EM', 'B', 'STRONG', 'A'].includes(child.nodeName)) {
      const element = document.createElement(child.localName);
      if (child.nodeName === 'A' && child.hasAttribute('href')) {
        const url = URL.parse(child.getAttribute('href'), sourceUrl);
        if (url && ['https:', 'http:'].includes(url.protocol)) element.href = url.href;
      }
      copyCitation(child, element);
      target.append(element);
    } else if (child.nodeType === Node.ELEMENT_NODE) {
      copyCitation(child, target);
    }
  }
}

async function loadPapers() {
  status.classList.add('is-visible');
  try {
    const response = await fetch(sourceUrl);
    if (!response.ok) throw new Error(`Papers source returned ${response.status}`);
    const source = new DOMParser().parseFromString(await response.text(), 'text/html');
    const papers = document.createDocumentFragment();

    for (const sourceList of source.querySelectorAll('main.papers ul')) {
      const section = sourceList.previousElementSibling;
      if (section?.localName !== 'h3' || section.textContent.trim() === 'Lecture notes') continue;

      const list = document.createElement('ul');
      for (const entry of sourceList.querySelectorAll(':scope > li')) {
        if (!hasGroupAuthor(entry)) continue;
        const item = document.createElement('li');
        copyCitation(entry, item);
        list.append(item);
      }

      if (list.childElementCount) {
        const heading = document.createElement('h4');
        heading.textContent = section.textContent.trim();
        papers.append(heading, list);
      }
    }

    if (!papers.childElementCount) throw new Error('No group papers matched');
    paperList.replaceChildren(papers);
    status.classList.remove('is-visible');
  } catch {
    const link = document.createElement('a');
    link.href = sourceUrl;
    link.textContent = 'Open the source publications page';
    status.replaceChildren('The group papers could not be loaded. ', link, '.');
  } finally {
    paperList.setAttribute('aria-busy', 'false');
  }
}

loadPapers();
