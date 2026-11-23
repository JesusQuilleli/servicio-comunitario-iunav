"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Menu } from "lucide-react";
import { Sidebar } from "@/components/Sidebar";
import { BuscadorGlobal } from "@/components/BuscadorGlobal";
import { CambiarPassword } from "@/components/CambiarPassword";
import { Button } from "@/components/ui/button";
import { useAuthStore } from "@/stores/authStore";
import { TITULOS, viewDeRuta } from "@/lib/rutas";

/**
 * Marco del panel: barra lateral, encabezado y la pantalla que toca ver.
 *
 * Las vistas ya no se eligen con estado local sino por la ruta, asi que `children`
 * es la pagina de App Router que se esta mostrando. Aqui solo quedan las dos
 * comprovaciones que el servidor no puede hacer por si mismo: que haya sesion y
 * que la clave temporal este cambiada.
 */
export function Shell({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const { usuario, logout } = useAuthStore();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    if (!usuario) {
      router.replace("/login");
    }
  }, [usuario, router]);

  if (!usuario) {
    return null;
  }

  const handleLogout = () => {
    logout();
    router.replace("/login");
  };

  // Con clave temporal el servidor responde 403 a todo menos al cambio de
  // contraseña, asi que la pantalla se muestra sola en vez de dejar al usuario
  // descubriendolo con errores.
  if (usuario.passwordTemporal) {
    return (
      <div className="flex h-screen items-center justify-center overflow-y-auto bg-background p-6">
        <div className="w-full space-y-4">
          <p className="text-center text-sm text-muted-foreground">
            Sesión de <span className="font-medium text-foreground">{usuario.nombreCompleto}</span>
          </p>
          <CambiarPassword obligatorio />
          <div className="text-center">
            <Button variant="ghost" size="sm" onClick={handleLogout}>
              Cerrar sesión
            </Button>
          </div>
        </div>
      </div>
    );
  }

  const vista = viewDeRuta(pathname);
  const titulo = vista ? TITULOS[vista] : "Comunidad IUNAV";

  return (
    <div className="flex h-screen bg-background overflow-hidden">
      <Sidebar
        userRole={usuario.rol}
        userName={usuario.nombreCompleto}
        onLogout={handleLogout}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex-1 flex flex-col overflow-hidden min-w-0">
        <header className="h-14 border-b bg-white flex items-center justify-between px-4 sm:px-6 shrink-0 gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <Button
              variant="ghost"
              size="icon"
              className="md:hidden h-8 w-8 shrink-0"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Abrir menú"
            >
              <Menu className="h-5 w-5" />
            </Button>
            <h2 className="text-sm font-semibold text-foreground truncate">{titulo}</h2>
          </div>
          <div className="flex items-center gap-3">
            <BuscadorGlobal />
          </div>
        </header>

        <main className="flex-1 overflow-y-auto p-4 sm:p-6 scrollbar-thin">{children}</main>
      </div>
    </div>
  );
}