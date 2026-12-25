
import { useEffect, useState } from "react";
import { useSelector } from "react-redux";
import { useAuth } from "../../api/useAuth.js";
import { useProfile } from "../../api/useProfile.js";

export default function Profile() {
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const currentRole = useSelector((state) => state.role.value);
  const { changeMode, logoutUser } = useAuth();
  const { getProfile } = useProfile();

  useEffect(() => {
    let isMounted = true;

    const fetchProfile = async () => {
      try {
        const response = await getProfile();
        if (isMounted) setProfile(response.data?.profile || null);
      } catch (error) {
        console.error("Failed to fetch profile:", error);
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    fetchProfile();
    return () => {
      isMounted = false;
    };
  }, [getProfile]);

  if (loading) {
    return <div className="w-full text-center text-gray-500 py-8">Loading profile...</div>;
  }

  return (
    <div className="w-full max-w-md space-y-4 rounded-2xl bg-white p-5 shadow-sm border border-gray-100">
      <h2 className="text-xl font-bold text-gray-800">Profile</h2>

      <div className="space-y-2 text-sm">
        <div className="flex justify-between border-b pb-2">
          <span className="text-gray-500">Name</span>
          <span className="font-semibold text-gray-800">{profile?.name || "N/A"}</span>
        </div>
        <div className="flex justify-between border-b pb-2">
          <span className="text-gray-500">Email</span>
          <span className="font-semibold text-gray-800">{profile?.email || "N/A"}</span>
        </div>
        <div className="flex justify-between border-b pb-2">
          <span className="text-gray-500">Phone</span>
          <span className="font-semibold text-gray-800">{profile?.phone || "N/A"}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-gray-500">Current mode</span>
          <span className="font-semibold capitalize text-gray-800">{currentRole}</span>
        </div>
      </div>

      {profile?.roles?.includes("receiver") && (
        <button
          type="button"
          onClick={changeMode}
          className="w-full rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 cursor-pointer"
        >
          Change mode
        </button>
      )}

      <button
        type="button"
        onClick={logoutUser}
        className="w-full rounded-lg bg-red-500 px-4 py-2 text-sm font-semibold text-white hover:bg-red-600 cursor-pointer"
      >
        Logout
      </button>
    </div>
  );
}