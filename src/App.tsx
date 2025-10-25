import { useState } from 'react';
import MedicineManagement from './features/medicines/MedicineManagement';
import PharmacyApproval from './features/pharmacies/PharmacyApproval';

const sections = [
  { key: 'medicines', label: 'Medicines' },
  { key: 'pharmacies', label: 'Pharmacy Approvals' },
] as const;

type SectionKey = (typeof sections)[number]['key'];

function App(): JSX.Element {
  const [activeSection, setActiveSection] = useState<SectionKey>('medicines');

  return (
    <div className="layout">
      <aside className="sidebar">
        <div>
          <h1>Pharma Admin</h1>
          <p style={{ margin: '0.25rem 0 0', fontSize: '0.85rem', opacity: 0.75 }}>
            Operational control center
          </p>
        </div>
        <nav style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
          {sections.map((section) => (
            <a
              key={section.key}
              className={section.key === activeSection ? 'active' : undefined}
              onClick={() => setActiveSection(section.key)}
              role="button"
              tabIndex={0}
              onKeyDown={(event) => {
                if (event.key === 'Enter' || event.key === ' ') {
                  event.preventDefault();
                  setActiveSection(section.key);
                }
              }}
              style={{ cursor: 'pointer' }}
            >
              {section.label}
            </a>
          ))}
        </nav>
      </aside>
      <main className="content">
        {activeSection === 'medicines' && <MedicineManagement />}
        {activeSection === 'pharmacies' && <PharmacyApproval />}
      </main>
    </div>
  );
}

export default App;
