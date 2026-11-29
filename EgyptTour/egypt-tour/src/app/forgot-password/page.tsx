import { Header } from "@/components/header";
import { PasswordResetForm } from "@/components/password-reset-form";
export default function ForgotPage(){return <><Header/><main className="page-shell"><p className="eyebrow">ACCOUNT RECOVERY</p><h1 className="page-title">Reset your password</h1><PasswordResetForm mode="request"/></main></>;}
