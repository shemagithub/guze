import { mediaUrl } from "../config/api";
import { AiOutlineSave } from "react-icons/ai";
import { HiOutlineSave } from "react-icons/hi";
import {
  ImageUpload,
  InputWithLabel,
  SimpleInput,
  WhiteButton,
} from "../components";
import SelectInput from "../components/SelectInput";
import { roles } from "../utils/data";
import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { getUserById, updateUser } from "../api/adminUsers";

const EditUser = () => {
  const params = useParams();
  const navigate = useNavigate();
  const userId = Number(params.id);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [inputObject, setInputObject] = useState({
    name: "",
    email: "",
    phone: "",
    password: "",
    confirmPassword: "",
    role: roles[0].value,
    status: "active",
  });
  const [profileImageFile, setProfileImageFile] = useState<File | null>(null);
  const [existingImageUrl, setExistingImageUrl] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      try {
        setLoading(true);
        const u = await getUserById(userId);
        setInputObject({
          name: u.name || "",
          email: u.email || "",
          phone: u.phone || "",
          password: "",
          confirmPassword: "",
          role: u.role || roles[0].value,
          status: u.status || "active",
        });
        const img = u.profile_image || u.profileImage || null;
        if (img) {
          const url =
            String(img).startsWith("http") || String(img).startsWith("data:")
              ? String(img)
              : mediaUrl(`profileImage/${img}`);
          setExistingImageUrl(url);
        } else {
          setExistingImageUrl(null);
        }
      } catch (e: any) {
        setError(e.message || "Failed to load user");
      } finally {
        setLoading(false);
      }
    })();
  }, [userId]);

  const handleUpdate = async () => {
    try {
      setSaving(true);
      if (inputObject.password && inputObject.password !== inputObject.confirmPassword) {
        alert("Passwords do not match");
        return;
      }
      const updates: any = {
        name: inputObject.name,
        email: inputObject.email,
        phone: inputObject.phone,
        role: inputObject.role,
        status: inputObject.status,
      };
      if (inputObject.password) updates.password = inputObject.password;
      if (profileImageFile) updates.profileImageFile = profileImageFile;
      await updateUser(userId, updates);
      alert("User updated");
      navigate("/users");
    } catch (e: any) {
      alert(e.message || "Failed to update user");
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className="p-6">Loading user...</div>;
  if (error) return <div className="p-6 text-red-500">{error}</div>;

  return (
    <div className="h-auto border-t border-blackSecondary border-1 flex dark:bg-primary-dark bg-secondary">
      <div className="dark:bg-primary-dark bg-secondary w-full ">
        <div className="dark:bg-primary-dark bg-secondary py-10">
          <div className="px-4 sm:px-6 lg:px-8 pb-8 border-b border-gray-800 flex justify-between items-center max-sm:flex-col max-sm:gap-5">
            <div className="flex flex-col gap-3">
              <h2 className="text-3xl font-bold leading-7 dark:text-secondary text-primary">
                Edit user
              </h2>
            </div>
            <div className="guze-page-actions">
              <button className="dark:bg-primary-dark border border-gray-600 w-48 py-2 text-lg dark:hover:border-gray-500 hover:border-gray-400 duration-200 flex items-center justify-center gap-x-2">
                <AiOutlineSave className="dark:text-secondary text-primary text-xl" />
                <span className="dark:text-secondary text-primary font-medium">
                  Save draft
                </span>
              </button>
              <button
                onClick={handleUpdate}
                disabled={saving}
                className="dark:bg-primary-dark bg-secondary border border-gray-600 w-48 py-2 text-lg dark:hover:border-gray-500 hover:border-gray-400 duration-200 flex items-center justify-center gap-x-2"
              >
                <HiOutlineSave className="dark:text-secondary text-primary text-xl" />
                <span className="dark:text-secondary text-primary font-medium">
                  {saving ? 'Updating...' : 'Update user'}
                </span>
              </button>
            </div>
          </div>

          {/* Add Product section here  */}
          <div className="px-4 sm:px-6 lg:px-8 pb-8 pt-8 grid grid-cols-2 gap-x-10 max-xl:grid-cols-1 max-xl:gap-y-10">
            {/* left div */}
            <div>
              <h3 className="text-2xl font-bold leading-7 dark:text-secondary text-primary">
                User information
              </h3>

              <div className="mt-4 flex flex-col gap-5">
                <InputWithLabel label="Name">
                  <SimpleInput
                    type="text"
                    placeholder="Enter a name..."
                    value={inputObject.name}
                    onChange={(e) =>
                      setInputObject({ ...inputObject, name: e.target.value })
                    }
                  />
                </InputWithLabel>

                <InputWithLabel label="Email">
                  <SimpleInput
                    type="text"
                    placeholder="Enter a email ..."
                    value={inputObject.email}
                    onChange={(e) =>
                      setInputObject({ ...inputObject, email: e.target.value })
                    }
                  />
                </InputWithLabel>

                <InputWithLabel label="Phone">
                  <SimpleInput
                    type="text"
                    placeholder="Enter a phone ..."
                    value={inputObject.phone}
                    onChange={(e) =>
                      setInputObject({ ...inputObject, phone: e.target.value })
                    }
                  />
                </InputWithLabel>

                <InputWithLabel label="Password">
                  <SimpleInput
                    type="password"
                    placeholder="Enter a password..."
                    value={inputObject.password}
                    onChange={(e) =>
                      setInputObject({
                        ...inputObject,
                        password: e.target.value,
                      })
                    }
                  />
                </InputWithLabel>

                <InputWithLabel label="Confirm password">
                  <SimpleInput
                    type="password"
                    placeholder="Enter a confirm password..."
                    value={inputObject.confirmPassword}
                    onChange={(e) =>
                      setInputObject({
                        ...inputObject,
                        confirmPassword: e.target.value,
                      })
                    }
                  />
                </InputWithLabel>

                <InputWithLabel label="Select role">
                  <SelectInput
                    selectList={roles}
                    value={inputObject.role}
                    onChange={(e) =>
                      setInputObject({ ...inputObject, role: e.target.value })
                    }
                  />
                </InputWithLabel>
              </div>
            </div>

            {/* right div */}
            <div>
              <h3 className="text-2xl font-bold leading-7 dark:text-secondary text-primary">
                Upload user image
              </h3>
              <ImageUpload
                initialPreviewUrl={existingImageUrl}
                onFileSelected={(f) => setProfileImageFile(f)}
              />

              <div className="flex justify-center gap-x-2 mt-5 flex-wrap">
                {/* Preview is shown inside ImageUpload */}
              </div>

            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
export default EditUser;
