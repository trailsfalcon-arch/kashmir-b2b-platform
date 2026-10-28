import { useEffect, useState } from 'react';
import { getSettings, updateSetting } from '../../api/admin';
import Button from '../../components/Button';
import toast from 'react-hot-toast';
import PageHeader from '../../components/PageHeader';

export default function AdminSettings() {
  const [settings, setSettings] = useState([]);
  const [edits, setEdits] = useState({});

  useEffect(() => {
    getSettings()
      .then((res) => setSettings(res.data || []))
      .catch(() => toast.error('Failed to load settings'));
  }, []);

  const save = async (key) => {
    try {
      await updateSetting(key, edits[key]);
      toast.success('Saved');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Save failed');
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Platform"
        title="Platform settings"
      />
      <div className="card card-static divide-y divide-[var(--border)]">
        {settings.map((s) => (
          <div key={s.key} className="p-4 flex flex-col sm:flex-row sm:items-center gap-3">
            <div className="flex-1">
              <p className="text-sm font-medium">{s.key}</p>
              <p className="text-xs text-[var(--text-secondary)]">{s.description}</p>
            </div>
            <input
              className="input-base w-48"
              defaultValue={s.value}
              onChange={(e) => setEdits((prev) => ({ ...prev, [s.key]: e.target.value }))}
            />
            <Button size="sm" onClick={() => save(s.key)}>Save</Button>
          </div>
        ))}
      </div>
    </div>
  );
}
