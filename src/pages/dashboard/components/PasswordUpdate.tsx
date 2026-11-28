import { useState } from 'react';
import { motion } from 'framer-motion';
import { Lock } from 'lucide-react';
import { toast } from 'sonner';
import { api, ApiError } from '@/lib/api';

// Previously a static form; now changes the password via POST /api/auth/password,
// which also signs out the user's other devices.
const PasswordUpdate = () => {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const reset = () => {
    setCurrentPassword('');
    setNewPassword('');
    setConfirm('');
    setError('');
  };

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    if (newPassword !== confirm) return setError('The new passwords don’t match.');
    setSaving(true);
    try {
      await api.post('/api/auth/password', { currentPassword, newPassword });
      toast.success('Password updated. Your other devices have been signed out.');
      reset();
    } catch (err) {
      setError(err instanceof ApiError ? err.errors[0]?.message ?? err.message : 'Could not update your password.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      className="p-6  "
    >
      <h2 className="font-poppins font-semibold leading-5 tracking-wide text-xl mb-4">
        Update Password
      </h2>
      <p className="font-normal text-left font-lato text-lg tracking-wide leading-7 text-[#8c8c8c] mb-6">
        Change your account password
      </p>
      <motion.div
        className="bg-white   p-6 rounded-lg shadow-sm border border-gray-100  "
        whileHover={{ scale: 1.01 }}
      >
        <form className="space-y-6" onSubmit={handleSubmit}>
          {error && (
            <p role="alert" className="text-sm text-red-600 bg-red-50 px-3 py-2 rounded">{error}</p>
          )}
          <div>
            <label htmlFor="currentPassword" className="block text-sm font-medium text-gray-700    mb-1">
              Current Password
            </label>
            <div className="relative">
              <input
                id="currentPassword"
                type="password"
                required
                autoComplete="current-password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                className="w-full p-2.5 pl-10 border border-gray-200   rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent    "
                placeholder="Enter current password"
              />
              <Lock
                className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400"
                size={16}
              />
            </div>
          </div>
          <div>
            <label htmlFor="newPassword" className="block text-sm font-medium text-gray-700    mb-1">
              New Password
            </label>
            <div className="relative">
              <Lock
                className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400"
                size={16}
              />

              <input
                id="newPassword"
                type="password"
                required
                minLength={10}
                maxLength={72}
                autoComplete="new-password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="w-full p-2.5 pl-10 border border-gray-200   rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent    "
                placeholder="At least 10 characters"
              />
            </div>
          </div>
          <div>
            <label htmlFor="confirmPassword" className="block text-sm font-medium text-gray-700    mb-1">
              Confirm New Password
            </label>
            <div className="relative">
              <Lock
                className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400"
                size={16}
              />

              <input
                id="confirmPassword"
                type="password"
                required
                autoComplete="new-password"
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                className="w-full p-2.5 pl-10 border border-gray-200   rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent    "
                placeholder="Confirm new password"
              />
            </div>
          </div>
          <div className="flex justify-end space-x-4">
            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              className="px-4 py-2 text-gray-600 bg-gray-100 rounded-lg hover:bg-gray-200"
              type="button"
              onClick={reset}
            >
              Cancel
            </motion.button>
            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              className="px-4 py-2 text-white bg-blue-600 rounded-lg hover:bg-blue-700 disabled:opacity-50"
              type="submit"
              disabled={saving}
            >
              {saving ? 'Saving…' : 'Update Password'}
            </motion.button>
          </div>
        </form>
      </motion.div>
    </motion.div>
  );
};

export default PasswordUpdate;