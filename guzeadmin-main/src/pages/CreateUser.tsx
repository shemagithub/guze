import { AiOutlineSave } from "react-icons/ai";
import { HiOutlineSave } from "react-icons/hi";
import {
  GuzeButton,
  ImageUpload,
  InputWithLabel,
  Sidebar,
  SimpleInput,
} from "../components";
import SelectInput from "../components/SelectInput";
import { roles } from "../utils/data";
import { useState } from "react";
import { createUser as apiCreateUser } from "../api/adminUsers";
import { useNavigate } from "react-router-dom";

const CreateUser = () => {
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [role, setRole] = useState<string | undefined>(undefined);
  const [status, setStatus] = useState<string | undefined>("active");
  const [profileImageFile, setProfileImageFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handlePublish = async () => {
    setError(null);
    if (!name.trim() || !email.trim() || !password) {
      setError("Name, email and password are required");
      return;
    }
    if (password !== confirmPassword) {
      setError("Passwords do not match");
      return;
    }
    setSubmitting(true);
    try {
      const payload = {
        name: lastName ? `${name} ${lastName}` : name,
        email,
        phone: phone || undefined,
        password,
        role,
        status,
        profileImageFile,
      };
      await apiCreateUser(payload);
      navigate("/users");
    } catch (e: any) {
      setError(e?.message || "Failed to create user");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="h-auto border-t border-blackSecondary border-1 flex dark:bg-primary-dark bg-secondary">
      <div className="dark:bg-primary-dark bg-secondary w-full ">
        <div className="dark:bg-primary-dark bg-secondary py-10">
          <div className="px-4 sm:px-6 lg:px-8 pb-8 border-b border-gray-800 flex justify-between items-center max-sm:flex-col max-sm:gap-5">
            <div className="flex flex-col gap-3">
              <h2 className="text-3xl font-bold leading-7 dark:text-secondary text-primary">
                Add new user
              </h2>
              {error && <p className="text-red-500 text-sm">{error}</p>}
            </div>
            <div className="guze-page-actions">
              <GuzeButton type="button" variant="secondary" className="gap-2">
                <AiOutlineSave className="text-xl" />
                Save draft
              </GuzeButton>
              <GuzeButton
                type="button"
                variant="primary"
                loading={submitting}
                disabled={submitting}
                onClick={handlePublish}
                className="gap-2"
              >
                <HiOutlineSave className="text-xl" />
                {submitting ? "Publishing..." : "Publish user"}
              </GuzeButton>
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
                    value={name}
                    onChange={(e: any) => setName(e.target.value)}
                  />
                </InputWithLabel>

                <InputWithLabel label="Lastname">
                  <SimpleInput
                    type="text"
                    placeholder="Enter a lastname..."
                    value={lastName}
                    onChange={(e: any) => setLastName(e.target.value)}
                  />
                </InputWithLabel>

                <InputWithLabel label="Email">
                  <SimpleInput
                    type="text"
                    placeholder="Enter a email ..."
                    value={email}
                    onChange={(e: any) => setEmail(e.target.value)}
                  />
                </InputWithLabel>

                <InputWithLabel label="Password">
                  <SimpleInput
                    type="password"
                    placeholder="Enter a password..."
                    value={password}
                    onChange={(e: any) => setPassword(e.target.value)}
                  />
                </InputWithLabel>

                <InputWithLabel label="Confirm password">
                  <SimpleInput
                    type="password"
                    placeholder="Enter a confirm password..."
                    value={confirmPassword}
                    onChange={(e: any) => setConfirmPassword(e.target.value)}
                  />
                </InputWithLabel>

                <InputWithLabel label="Select role">
                  <SelectInput selectList={roles} onChange={(val: any) => setRole(val)} />
                </InputWithLabel>
              </div>
            </div>

            {/* right div */}
            <div>
              <h3 className="text-2xl font-bold leading-7 dark:text-secondary text-primary">
                Upload user image
              </h3>
              <ImageUpload onFileSelected={(f) => setProfileImageFile(f)} />
              <div className="mt-4">
                <InputWithLabel label="Phone">
                  <SimpleInput type="text" placeholder="Enter a phone..." value={phone} onChange={(e: any) => setPhone(e.target.value)} />
                </InputWithLabel>
              </div>
              <div className="mt-4">
                <InputWithLabel label="Status">
                  <SimpleInput type="text" placeholder="active/inactive" value={status} onChange={(e: any) => setStatus(e.target.value)} />
                </InputWithLabel>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
export default CreateUser;
