import React, { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import { AxiosError } from "axios";
import AuthLayout from "../component/layout/AuthLayout";
import { InputField } from "../component/customeComp/InputField";
import OtpInput from "../component/customeComp/OtpInput";
import CustomButton from "../component/CustomButton";
import { usePhoneLogin, useRequestPhoneOtp } from "../../hook/useAuth";
import { logoutUser, type AuthResponse } from "../../api/authApi";
import { useAuth } from "../../context/AuthContext";
import { normalizeUser } from "../../utils/normalizeUser";

const MARKET_REP_ROLE = 6000;

const COUNTRY_CODES = [
  { code: "NG", flag: "🇳🇬", name: "Nigeria", dial: "+234" },
  { code: "GH", flag: "🇬🇭", name: "Ghana", dial: "+233" },
  { code: "KE", flag: "🇰🇪", name: "Kenya", dial: "+254" },
  { code: "ZA", flag: "🇿🇦", name: "South Africa", dial: "+27" },
  { code: "US", flag: "🇺🇸", name: "United States", dial: "+1" },
  { code: "CA", flag: "🇨🇦", name: "Canada", dial: "+1" },
  { code: "GB", flag: "🇬🇧", name: "United Kingdom", dial: "+44" },
  { code: "IN", flag: "🇮🇳", name: "India", dial: "+91" },
  { code: "AE", flag: "🇦🇪", name: "United Arab Emirates", dial: "+971" },
];

const buildPhoneNumber = (countryCode: string, rawPhone: string) => {
  const country =
    COUNTRY_CODES.find((item) => item.code === countryCode) || COUNTRY_CODES[0];
  const local = String(rawPhone || "")
    .replace(/\D/g, "")
    .replace(/^0+/, "");
  if (!local) return { error: "Phone number is required." };
  if (country.code === "NG") {
    if (!/^[789][01]\d{8}$/.test(local)) {
      return { error: "Enter a valid Nigerian phone number." };
    }
  } else {
    const digits = `${country.dial}${local}`.replace(/\D/g, "");
    if (digits.length < 8 || digits.length > 15) {
      return { error: "Enter a valid phone number." };
    }
  }
  return { phoneNumber: `${country.dial}${local}` };
};

interface ApiErrorResponse {
  message?: string;
}

const LoginPage: React.FC = () => {
  const [phone, setPhone] = useState("");
  const [countryCode, setCountryCode] = useState("NG");
  const [otpSent, setOtpSent] = useState(false);
  const [otpPhone, setOtpPhone] = useState("");
  const [otpDigits, setOtpDigits] = useState<string[]>(Array(6).fill(""));
  const [resendIn, setResendIn] = useState(0);
  const [phoneError, setPhoneError] = useState("");
  const [devCode, setDevCode] = useState<string | null>(null);
  const [otpDelivery, setOtpDelivery] = useState<string | null>(null);
  const otp = otpDigits.join("");

  const navigate = useNavigate();
  const location = useLocation();
  const { setUser } = useAuth();

  const requestPhoneOtp = useRequestPhoneOtp();
  const phoneLogin = usePhoneLogin();

  useEffect(() => {
    if (resendIn <= 0) return undefined;
    const timer = setTimeout(() => {
      setResendIn((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => clearTimeout(timer);
  }, [resendIn]);

  const finishLogin = async (data: AuthResponse) => {
    const role = data?.user?.role;
    if (role !== MARKET_REP_ROLE) {
      await logoutUser().catch(() => {});
      // iOS keeps the token in localStorage; drop it so it cannot linger.
      localStorage.removeItem("token");
      localStorage.removeItem("userId");
      localStorage.removeItem("authUser");
      setUser(null);

      toast.error(
        "Access denied. This portal is for Market Representatives only.",
      );
      return;
    }
    const normalizedUser = data?.user ? normalizeUser(data.user) : null;
    if (normalizedUser) {
      setUser(normalizedUser);
    }

    toast.success("Login successful!");

    if (normalizedUser?.profile_completed) {
      const from = location.state?.from;
      const target =
        typeof from === "string" &&
        from.startsWith("/") &&
        !from.startsWith("//")
          ? from
          : "/dashboard";
      navigate(target, { replace: true });
    } else {
      navigate("/profile", {
        replace: true,
        state: { returnTo: location.state?.from },
      });
    }
  };

  const requestPhoneCode = (phoneNumber: string) => {
    if (requestPhoneOtp.isPending) return;
    setPhoneError("");

    requestPhoneOtp.mutate(
      { phoneNumber, scope: "market_rep" },
      {
        onSuccess: (res) => {
          setOtpPhone(phoneNumber);
          setOtpDigits(Array(6).fill(""));
          setOtpSent(true);
          setDevCode(res?.devCode ?? null);
          setOtpDelivery(res?.delivery ?? null);
          setResendIn(res?.resendAfterSeconds ?? 30);
          toast.success(res?.message || "Verification code sent.");
        },
        onError: (err: AxiosError<ApiErrorResponse>) => {
          setPhoneError(
            err?.response?.data?.message ||
              "Unable to send verification code. Please try again.",
          );
        },
      },
    );
  };

  const handleVerifyPhone = () => {
    if (phoneLogin.isPending) return;
    if (!/^\d{6}$/.test(otp)) {
      setPhoneError("Enter the 6-digit verification code.");
      return;
    }

    setPhoneError("");
    phoneLogin.mutate(
      { phoneNumber: otpPhone, otp, scope: "market_rep" },
      {
        onSuccess: async (data: AuthResponse) => {
          await finishLogin(data);
        },
        onError: (err: AxiosError<ApiErrorResponse>) => {
          setPhoneError(
            err?.response?.data?.message ||
              "Invalid or expired verification code.",
          );
        },
      },
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (otpSent) {
      handleVerifyPhone();
      return;
    }
    if (requestPhoneOtp.isPending) return;
    setPhoneError("");
    const built = buildPhoneNumber(countryCode, phone);
    if (built.error) {
      setPhoneError(built.error);
      return;
    }
    requestPhoneCode(built.phoneNumber!);
  };

  const isPhoneSubmitting = otpSent
    ? phoneLogin.isPending
    : requestPhoneOtp.isPending;
  const otpPrompt = devCode
    ? "Enter the 6-digit development code below."
    : otpDelivery === "email"
      ? "Enter the 6-digit verification code we sent to your email."
      : `Enter the 6-digit verification code we sent to ${otpPhone}.`;

  return (
    <AuthLayout
      title="Welcome Back"
      subtitle="Sign in to continue your MarketHub journey"
      buttonText="Sign Up"
      buttonPath="/signup"
      formSide="left"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {otpSent ? (
          <>
            <p className="text-sm text-gray-600">{otpPrompt}</p>

            {devCode && (
              <p className="rounded-md bg-green-50 px-3 py-2 text-sm text-green-800">
                Development login code:{" "}
                <span className="font-semibold">{devCode}</span>
              </p>
            )}

            <div className="space-y-2">
              <label className="block text-start text-sm font-medium text-black">
                Verification Code <span className="text-red-500">*</span>
              </label>
              <OtpInput
                length={6}
                value={otpDigits}
                onChange={(next) => {
                  setOtpDigits(next);
                  if (phoneError) setPhoneError("");
                }}
                hasError={Boolean(phoneError)}
                disabled={phoneLogin.isPending}
              />
              {phoneError && (
                <p className="text-center text-sm text-red-600">{phoneError}</p>
              )}
            </div>

            <div className="flex items-center justify-between gap-3 text-sm">
              <button
                type="button"
                onClick={() => {
                  setOtpSent(false);
                  setOtpDigits(Array(6).fill(""));
                  setPhoneError("");
                  setDevCode(null);
                  setOtpDelivery(null);
                  setResendIn(0);
                }}
                className="text-gray-600 hover:text-gray-900"
              >
                Use a different number
              </button>
              {resendIn > 0 ? (
                <span className="text-gray-500">
                  Resend code in {resendIn}s
                </span>
              ) : (
                <button
                  type="button"
                  onClick={() => requestPhoneCode(otpPhone)}
                  disabled={requestPhoneOtp.isPending}
                  className="text-[#0F8128] font-semibold hover:underline disabled:opacity-50"
                >
                  {requestPhoneOtp.isPending ? "Sending..." : "Resend code"}
                </button>
              )}
            </div>

            <CustomButton
              type="submit"
              isLoading={phoneLogin.isPending}
              loadingText="Verifying..."
            >
              Verify &amp; Login
            </CustomButton>
          </>
        ) : (
          <>
            <p className="text-center text-sm text-gray-600">
              Let&apos;s start with your phone number
            </p>

            <div className="flex items-start gap-2">
              <select
                aria-label="Country code"
                value={countryCode}
                onChange={(e) => {
                  setCountryCode(e.target.value);
                  if (phoneError) setPhoneError("");
                }}
                className="h-[38px] w-[112px] shrink-0 rounded-lg border border-gray-300 bg-white px-2 text-sm text-gray-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500"
              >
                {COUNTRY_CODES.map((country) => (
                  <option key={country.code} value={country.code}>
                    {country.flag} {country.dial}
                  </option>
                ))}
              </select>
              <div className="flex-1">
                <InputField
                  name="phone"
                  type="tel"
                  value={phone}
                  onChange={(e) => {
                    setPhone(e.target.value);
                    if (phoneError) setPhoneError("");
                  }}
                  placeholder="Enter phone number"
                  autoComplete="tel-national"
                  required
                  error={phoneError}
                  disabled={requestPhoneOtp.isPending}
                />
              </div>
            </div>

            <p className="text-sm text-gray-500">
              We&apos;ll send a 6-digit verification code to this number.
            </p>

            <CustomButton
              type="submit"
              isLoading={isPhoneSubmitting}
              loadingText="Sending..."
            >
              Login
            </CustomButton>
          </>
        )}
      </form>
    </AuthLayout>
  );
};

export default LoginPage;
