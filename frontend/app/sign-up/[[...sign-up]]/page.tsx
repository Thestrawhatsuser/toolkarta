import { SignUp } from "@clerk/nextjs";

export default function SignUpPage() {
  return (
    <div
      style={{
        minHeight: "100vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: "#c9cdd6",
        padding: "24px",
      }}
    >
      <SignUp path="/sign-up" routing="path" />
    </div>
  );
}
