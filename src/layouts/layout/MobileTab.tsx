import { useState } from "react";
import { Dialog, DialogPanel } from "@headlessui/react";
import { IoIosClose } from "react-icons/io";
import { IoMenu } from "react-icons/io5";
import { NavConfig } from "@src/consts";

export default function MobileTab() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <>
      <nav
        className="fixed lg:hidden top-0 left-0 h-12 px-4 w-full flex items-center justify-between z-40 backdrop-blur-md"
        style={{
          backgroundColor: "var(--ui-surface)",
          borderBottom: "1.5px solid var(--ui-border)",
          boxShadow: "0 3px 0 var(--ui-shadow)",
        }}
      >
        <a
          href="/"
          className="font-black text-lg tracking-wide"
          style={{ color: "var(--ui-text)" }}
        >
          JiPa<span className="text-red-400">i</span> Store
        </a>
        <button
          type="button"
          onClick={() => setMobileMenuOpen(true)}
          aria-label="打开导航菜单"
          className="p-1"
          style={{ color: "var(--ui-text)" }}
        >
          <IoMenu className="text-2xl" />
        </button>
      </nav>

      <Dialog
        className="lg:hidden"
        open={mobileMenuOpen}
        onClose={setMobileMenuOpen}
      >
        <div className="fixed inset-0 z-50 bg-slate-950/40 backdrop-blur-xs" />
        <DialogPanel
          className="fixed inset-y-0 right-0 z-50 w-72 max-w-[82vw] overflow-y-auto px-5 py-5"
          style={{
            backgroundColor: "var(--ui-surface)",
            borderLeft: "1.5px solid var(--ui-border)",
            color: "var(--ui-text)",
          }}
        >
          <div
            className="flex items-center justify-between pb-3 mb-4"
            style={{ borderBottom: "1.5px solid var(--ui-border-soft)" }}
          >
            <span className="text-sm font-mono font-bold tracking-wider">
              MENU
            </span>
            <button
              type="button"
              className="-m-1.5 p-1.5"
              style={{ color: "var(--ui-text)" }}
              onClick={() => setMobileMenuOpen(false)}
            >
              <span className="sr-only">Close menu</span>
              <IoIosClose className="text-3xl" aria-hidden="true" />
            </button>
          </div>

          <div className="space-y-2">
            {NavConfig.map((item) => (
              <a
                key={item.name}
                href={item.href}
                onClick={() => setMobileMenuOpen(false)}
                className="pixel-subcard block px-4 py-2.5 text-sm font-semibold"
                style={{ color: "var(--ui-text)" }}
              >
                {item.name}
              </a>
            ))}
          </div>
        </DialogPanel>
      </Dialog>
    </>
  );
}
