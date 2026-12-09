import { describe, it, expect } from "vitest";
import { screen } from "@testing-library/react";
import { Route, Routes } from "react-router-dom";
import { renderWithProviders } from "../test/utils";
import RoleRoute from "./RoleRoute";

function renderAdminOnly(loggedInAs) {
    return renderWithProviders(
        <Routes>
            <Route
                path="/admin-page"
                element={
                    <RoleRoute allowedRoles={["ADMIN"]}>
                        <div>ADMIN PAGE</div>
                    </RoleRoute>
                }
            />
            <Route path="/" element={<div>HOME PAGE</div>} />
        </Routes>,
        { route: "/admin-page", loggedInAs }
    );
}

describe("RoleRoute", () => {
    it("shows the page to an allowed role", () => {
        renderAdminOnly("ADMIN");
        expect(screen.getByText("ADMIN PAGE")).toBeInTheDocument();
    });

    it("sends an employee back to home", async () => {
        renderAdminOnly("EMPLOYEE");
        expect(await screen.findByText("HOME PAGE")).toBeInTheDocument();
        expect(screen.queryByText("ADMIN PAGE")).not.toBeInTheDocument();
    });

    it("sends a system admin back to home", async () => {
        renderAdminOnly("SYSTEM_ADMIN");
        expect(await screen.findByText("HOME PAGE")).toBeInTheDocument();
    });
});