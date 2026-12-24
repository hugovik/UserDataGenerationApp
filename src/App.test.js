import React from 'react';
import {createRoot} from 'react-dom/client';
import {act} from 'react';
import App from './App';

// CRA's Jest 27 resolves the package's browser ESM build; icons are not part of this smoke test.
jest.mock('lucide-react',()=>Object.fromEntries(['Database','Github','Moon','Sun','Download','Copy','Plus','Trash2','ChevronLeft','ChevronRight','Settings2','Play','CheckCircle2','Search'].map(name=>[name,()=>null])));

test('renders dataset generator', () => {
  globalThis.IS_REACT_ACT_ENVIRONMENT=true;
  const container=document.createElement('div');
  document.body.appendChild(container);
  const root=createRoot(container);
  act(()=>root.render(<App/>));
  expect(container.textContent).toContain('MockData Studio');
  expect(container.textContent).toContain('Generate dataset');
  act(()=>root.unmount());
  container.remove();
});

test('utility preset generates records and paginates', () => {
  globalThis.IS_REACT_ACT_ENVIRONMENT=true;
  const container=document.createElement('div');
  document.body.appendChild(container);
  const root=createRoot(container);
  const click=text=>act(()=>Array.from(container.querySelectorAll('button')).find(b=>b.textContent.trim()===text).click());
  act(()=>root.render(<App/>));
  click('Canadian utility');
  click('Generate dataset');
  expect(container.textContent).toContain('100 records · 15 fields');
  expect(container.querySelectorAll('tbody tr')).toHaveLength(15);
  expect(container.textContent).toContain('Alberta');
  act(()=>container.querySelector('[aria-label="Next page"]').click());
  expect(container.textContent).toContain('16–30 of 100');
  act(()=>root.unmount());
  container.remove();
});
