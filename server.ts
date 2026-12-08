import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DATA_FILE = path.join(__dirname, 'contacts.json');

interface Contact {
  id: string;
  name: string;
  email: string;
  phone: string;
  company: string;
  title: string;
  category: 'Család' | 'Munka' | 'Barátok' | 'Egyéb';
  notes: string;
  isFavorite: boolean;
  avatarUrl?: string;
  updatedAt: string;
}

const DEFAULT_CONTACTS: Contact[] = [
  {
    id: '1',
    name: 'Kovács Anna',
    email: 'kovacs.anna@pelda.hu',
    phone: '+36 30 123 4567',
    company: 'Innováció Kft.',
    title: 'Projektmenedzser',
    category: 'Munka',
    notes: 'Q3 projekt egyeztetés folyamatban. Kedveli a kávét.',
    isFavorite: true,
    avatarUrl: '',
    updatedAt: new Date().toISOString()
  },
  {
    id: '2',
    name: 'Nagy Péter',
    email: 'peter.nagy@designstudio.hu',
    phone: '+36 20 987 6543',
    company: 'Pixel Stúdió',
    title: 'Vezető UI/UX Tervező',
    category: 'Munka',
    notes: 'Arculati frissítés megbeszélései.',
    isFavorite: true,
    avatarUrl: '',
    updatedAt: new Date().toISOString()
  },
  {
    id: '3',
    name: 'Szabó Eszter',
    email: 'eszter.szabo@gmail.com',
    phone: '+36 70 555 3322',
    company: '-',
    title: 'Szabadúszó Fordító',
    category: 'Barátok',
    notes: 'Közös túrázás a hétvégén.',
    isFavorite: false,
    avatarUrl: '',
    updatedAt: new Date().toISOString()
  }
];

// Ensure contacts.json exists
function getContacts(): Contact[] {
  try {
    if (!fs.existsSync(DATA_FILE)) {
      fs.writeFileSync(DATA_FILE, JSON.stringify(DEFAULT_CONTACTS, null, 2), 'utf-8');
      return DEFAULT_CONTACTS;
    }
    const data = fs.readFileSync(DATA_FILE, 'utf-8');
    return JSON.parse(data);
  } catch (err) {
    console.error('Error reading contacts file:', err);
    return DEFAULT_CONTACTS;
  }
}

function saveContacts(contacts: Contact[]) {
  fs.writeFileSync(DATA_FILE, JSON.stringify(contacts, null, 2), 'utf-8');
}

async function startServer() {
  const app = express();
  const PORT = Number(process.env.PORT) || 3000;

  app.use(express.json({ limit: '10mb' }));

  // API Routes
  app.get('/api/contacts', (req, res) => {
    const contacts = getContacts();
    res.json(contacts);
  });

  app.post('/api/contacts', (req, res) => {
    const contacts = getContacts();
    const newContact: Contact = {
      id: Date.now().toString(),
      name: req.body.name || 'Névtelen',
      email: req.body.email || '',
      phone: req.body.phone || '',
      company: req.body.company || '',
      title: req.body.title || '',
      category: req.body.category || 'Egyéb',
      notes: req.body.notes || '',
      isFavorite: !!req.body.isFavorite,
      avatarUrl: req.body.avatarUrl || '',
      updatedAt: new Date().toISOString()
    };
    contacts.unshift(newContact);
    saveContacts(contacts);
    res.status(201).json(newContact);
  });

  app.put('/api/contacts/:id', (req, res) => {
    const { id } = req.params;
    const contacts = getContacts();
    const index = contacts.findIndex(c => c.id === id);
    if (index === -1) {
      return res.status(404).json({ error: 'Névjegy nem található' });
    }

    const updated: Contact = {
      ...contacts[index],
      ...req.body,
      id,
      updatedAt: new Date().toISOString()
    };
    contacts[index] = updated;
    saveContacts(contacts);
    res.json(updated);
  });

  app.delete('/api/contacts/:id', (req, res) => {
    const { id } = req.params;
    let contacts = getContacts();
    const filtered = contacts.filter(c => c.id !== id);
    if (filtered.length === contacts.length) {
      return res.status(404).json({ error: 'Névjegy nem található' });
    }
    saveContacts(filtered);
    res.json({ success: true });
  });

  app.post('/api/contacts/import', (req, res) => {
    try {
      const imported = req.body;
      if (!Array.isArray(imported)) {
        return res.status(400).json({ error: 'Érvénytelen JSON formátum: tömb szükséges' });
      }
      saveContacts(imported);
      res.json({ success: true, count: imported.length });
    } catch (err) {
      res.status(400).json({ error: 'Hiba a JSON importálása során' });
    }
  });

  // Vite integration for development
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa'
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
