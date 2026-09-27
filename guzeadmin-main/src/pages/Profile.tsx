import { mediaUrl } from "../config/api";
import { HiOutlineSave, HiOutlineUpload } from "react-icons/hi";
import { InputWithLabel, SimpleInput } from "../components";
import { useEffect, useRef, useState } from "react";
import { verifyCurrentUser, updateUser as apiUpdateUser } from "../api/adminUsers";
import defaultProfile from "../assets/profile.jpg";

const Profile = () => {
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [profileImageFile, setProfileImageFile] = useState<File | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [inputObject, setInputObject] = useState({
    username: "",
    email: "",
    password: "",
    confirmPassword: "",
  });

  useEffect(() => {
    let mounted = true;
    verifyCurrentUser()
      .then((u) => {
        if (!mounted) return;
        setUser(u);
        setInputObject((prev) => ({
          ...prev,
          username: u?.name || u?.Name || "",
          email: u?.email || u?.Email || "",
        }));
      })
      .catch(() => {})
      .finally(() => setLoading(false));
    return () => { mounted = false; };
  }, []);

  const displayName = user?.name || user?.Name || 'User';
  const displayRole = user?.role || user?.Role || 'Admin';
  const profileImage = user?.profile_image ? mediaUrl(`profileImage/${user.profile_image}`) || defaultProfile : defaultProfile;

  const triggerImagePicker = () => fileInputRef.current?.click();

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0] || null;
    setProfileImageFile(f);
  };

  const handleSave = async () => {
    if (!user) return;
    setError(null);
    setSuccess(null);

    if (!inputObject.username.trim() || !inputObject.email.trim()) {
      setError('Name and email are required');
      return;
    }
    if (inputObject.password && inputObject.password !== inputObject.confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    setSaving(true);
    try {
      const userId = user.id || user.Name; // backend handles both id/Name
      const updates: any = {
        name: inputObject.username.trim(),
        email: inputObject.email.trim(),
      };
      if (inputObject.password) updates.password = inputObject.password;
      if (profileImageFile) updates.profileImageFile = profileImageFile;

      const updated = await apiUpdateUser(userId, updates);
      setUser(updated);
      setSuccess('Profile updated successfully');
      // Reset password fields after success
      setInputObject((prev) => ({ ...prev, password: '', confirmPassword: '' }));
      // Clear selected image file
      setProfileImageFile(null);
    } catch (e: any) {
      setError(e?.message || 'Failed to update profile');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="guze-page w-full min-w-0">
        <div className="dark:bg-primary-dark bg-secondary py-10">
          <div className="px-4 sm:px-6 lg:px-8 pb-8 border-b border-gray-800 flex justify-between items-center max-sm:flex-col max-sm:gap-5">
            <div className="flex flex-col gap-1">
              <h2 className="text-3xl font-bold leading-7 dark:text-secondary text-primary">
                Your Profile
              </h2>
              {error && <span className="text-red-500 text-sm">{error}</span>}
              {success && <span className="text-green-500 text-sm">{success}</span>}
            </div>
            <button onClick={handleSave} disabled={saving} className="dark:bg-primary-dark bg-secondary border border-gray-600 w-48 py-2 text-lg dark:hover:border-gray-500 hover:border-gray-400 duration-200 flex items-center justify-center gap-x-2">
              <HiOutlineSave className="dark:text-secondary text-primary text-xl" />
              <span className="dark:text-secondary text-primary font-medium">
                {saving ? 'Saving...' : 'Update profile'}
              </span>
            </button>
          </div>
          <div className="px-4 sm:px-6 lg:px-8 pb-8 pt-8">
            {/* Profile details section */}
            <div className="flex flex-col gap-4">
              {/* Example: Displaying user information */}
              <div className="flex justify-between items-center max-sm:flex-col max-sm:gap-10">
              <div className="flex items-center gap-4">
                <img
                  src={profileImage}
                  alt="Profile"
                  className="rounded-full w-20 h-20 object-cover"
                />
                <div>
                  <p className="dark:text-secondary text-primary text-xl">
                    {loading ? 'Loading...' : displayName}
                  </p>
                  <p className="dark:text-secondary text-primary">
                    {loading ? '' : displayRole}
                  </p>
                </div>
              </div>
              
              <button onClick={triggerImagePicker} className="dark:bg-primary-dark bg-secondary border border-gray-600 w-72 py-2 text-lg dark:hover:border-gray-500 hover:border-gray-400 duration-200 flex items-center justify-center gap-x-2">
              <HiOutlineUpload className="dark:text-secondary text-primary text-xl" />
              <span className="dark:text-secondary text-primary font-medium">
              Change profile picture
              </span>
            </button>
            <input ref={fileInputRef} onChange={handleFileChange} type="file" accept="image/*" className="hidden" />
              </div>
              {/* Additional sections like password change, email update, etc. */}
              <div className="flex flex-col gap-3 mt-5">
                <InputWithLabel label="Your username">
                  <SimpleInput
                    type="text"
                    placeholder="Your username"
                    value={inputObject.username}
                    onChange={(e) =>
                      setInputObject({
                        ...inputObject,
                        username: e.target.value,
                      })
                    }
                  />
                </InputWithLabel>
                <InputWithLabel label="Your email">
                  <SimpleInput
                    type="text"
                    placeholder="Your email"
                    value={inputObject.email}
                    onChange={(e) =>
                      setInputObject({ ...inputObject, email: e.target.value })
                    }
                  />
                </InputWithLabel>
                <InputWithLabel label="New password">
                  <SimpleInput
                    type="password"
                    placeholder="Enter your new password..."
                    value={inputObject.password}
                    onChange={(e) =>
                      setInputObject({
                        ...inputObject,
                        password: e.target.value,
                      })
                    }
                  />
                </InputWithLabel>
                <InputWithLabel label="Confirm new password">
                  <SimpleInput
                    type="password"
                    placeholder="Confirm your new password..."
                    value={inputObject.confirmPassword}
                    onChange={(e) =>
                      setInputObject({
                        ...inputObject,
                        confirmPassword: e.target.value,
                      })
                    }
                  />
                </InputWithLabel>
              </div>
            </div>
          </div>
          {/* Notifications section, already implemented in the provided code */}
        </div>
      </div>
  );
};

export default Profile;
