import { SignIn } from "@clerk/nextjs";

export default function SignInPage() {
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
      <SignIn path="/sign-in" routing="path" />
    </div>
  );
}
