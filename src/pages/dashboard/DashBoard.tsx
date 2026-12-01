import { useAuth } from "../../auth/AuthProvider";

function DashBoard(){
    const {logout} = useAuth();
    return (
        <>
        <h2>DashBoard Page</h2>
        <button onClick={logout}>LogOut</button>
        </>
    );
}

export default DashBoard;