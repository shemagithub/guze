import { mediaUrl } from "../config/api";
import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
// Sidebar removed - now handled by layout
import { getUserById, getUserAddresses } from "../api/adminUsers";

const ViewUser = () => {
  const params = useParams();
  const userId = Number(params.id);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [user, setUser] = useState<any>(null);
  const [addresses, setAddresses] = useState<any[]>([]);

  useEffect(() => {
    (async () => {
      try {
        setLoading(true);
        const u = await getUserById(userId);
        const a = await getUserAddresses(userId);
        setUser(u);
        setAddresses(a);
      } catch (e: any) {
        setError(e.message || "Failed to load user");
      } finally {
        setLoading(false);
      }
    })();
  }, [userId]);

  if (loading) return <div className="p-6 dark:text-secondary text-primary">Loading...</div>;
  if (error) return <div className="p-6 text-red-500">{error}</div>;
  if (!user) return <div className="p-6 dark:text-secondary text-primary">No user found.</div>;

  return (
    <div className="guze-page w-full min-w-0">
        <div className="dark:bg-primary-dark bg-secondary py-10 px-4 sm:px-6 lg:px-8">
          <h2 className="text-3xl font-bold leading-7 dark:text-secondary text-primary mb-6">User details</h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-white dark:bg-primary-dark border border-gray-700 p-4">
              <h3 className="text-xl font-semibold mb-3 dark:text-secondary text-primary">Basic Info</h3>
              <p className="dark:text-secondary text-primary"><strong>Name:</strong> {user.name}</p>
              <p className="dark:text-secondary text-primary"><strong>Email:</strong> {user.email}</p>
              <p className="dark:text-secondary text-primary"><strong>Phone:</strong> {user.phone || '-'}</p>
              <p className="dark:text-secondary text-primary"><strong>Role:</strong> {user.role || 'user'}</p>
              <p className="dark:text-secondary text-primary"><strong>Status:</strong> {user.status || 'active'}</p>
              <p className="dark:text-secondary text-primary"><strong>Verified:</strong> {user.email_verified ? 'Yes' : 'No'}</p>
              <p className="dark:text-secondary text-primary"><strong>Created:</strong> {user.created_at ? new Date(user.created_at).toLocaleString() : '-'}</p>
            </div>

            <div className="bg-white dark:bg-primary-dark border border-gray-700 p-4">
              <h3 className="text-xl font-semibold mb-3 dark:text-secondary text-primary">Profile Image</h3>
              {user.profile_image ? (
                <img className="w-32 h-32 object-cover rounded" src={mediaUrl(`profileImage/${user.profile_image}`) || ''} alt="Profile" />
              ) : (
                <div className="text-gray-500">No image</div>
              )}
            </div>
          </div>

          <div className="mt-8">
            <h3 className="text-2xl font-bold leading-7 dark:text-secondary text-primary mb-4">Addresses</h3>
            {addresses.length === 0 ? (
              <div className="text-gray-500">No addresses</div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {addresses.map((addr) => (
                  <div key={addr.id} className="border border-gray-700 p-4 bg-white dark:bg-primary-dark">
                    <p className="font-semibold dark:text-secondary text-primary">{addr.first_name} {addr.last_name}</p>
                    <p className="dark:text-secondary text-primary">{addr.email} � {addr.phone}</p>
                    <p className="dark:text-secondary text-primary">{addr.street_address}{addr.street_address2 ? `, ${addr.street_address2}` : ''}</p>
                    <p className="dark:text-secondary text-primary">{addr.city}, {addr.province} {addr.zip_code}</p>
                    <p className="dark:text-secondary text-primary">{addr.country}</p>
                    <p className="text-sm text-gray-500 mt-1">{addr.created_at ? new Date(addr.created_at).toLocaleString() : ''}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
  );
};

export default ViewUser;
