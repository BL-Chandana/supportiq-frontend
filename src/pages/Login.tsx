import { useNavigate } from "react-router-dom";
import { useAuth } from "../auth/AuthProvider";

function LogInPage() {

    const { login } = useAuth();

  const navigate = useNavigate();

  // const handleOnClick = () => {
  //   console.log("OnClick");
  //   navigate("/dashboard");
  // }
  return(
    <div>
      <h2>Login Page</h2>
      <button onClick={login}>Login</button>
    </div>
  );
}

export default LogInPage;