import { act, cleanup, fireEvent, render } from "@testing-library/react";
import { StrictMode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { dispose, play, disconnect, loseContext } = vi.hoisted(() => ({
  dispose: vi.fn(), play: vi.fn(), disconnect: vi.fn(), loseContext: vi.fn(),
}));

vi.mock("./scene", () => ({
  readPalette: () => ({}),
  CupScene: class {
    play = play;
    dispose = dispose;
    setSize() {}
  },
}));

describe("finish visual", () => {
  let motion: EventTarget & { matches: boolean };
  let theme: EventTarget & { matches: boolean };

  beforeEach(() => {
    vi.resetModules();
    motion = Object.assign(new EventTarget(), { matches: false });
    theme = Object.assign(new EventTarget(), { matches: false });
    vi.stubGlobal("matchMedia", (query: string) => query.includes("motion") ? motion : theme);
    vi.stubGlobal("ResizeObserver", class {
      observe() {}
      disconnect = disconnect;
    });
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue({
      isContextLost: () => false,
      getExtension: () => ({ loseContext }),
    } as unknown as WebGL2RenderingContext);
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    vi.clearAllMocks();
  });

  it("uses SVG without WebGL 2", async () => {
    vi.mocked(HTMLCanvasElement.prototype.getContext).mockReturnValue(null);
    const { Finish, preloadFinish } = await import("./Finish");
    await preloadFinish();
    expect(render(<Finish />).container.querySelector("svg")).toBeInTheDocument();
  });

  it("keeps SVG when the download completes late, then uses 3D next time", async () => {
    const { Finish, preloadFinish } = await import("./Finish");
    const pending = preloadFinish();
    const first = render(<Finish />);
    await pending;
    first.rerender(<Finish />);
    expect(first.container.querySelector("svg")).toBeInTheDocument();
    first.unmount();
    expect(render(<Finish />).container.querySelector("canvas")).toBeInTheDocument();
    expect(play).toHaveBeenCalledWith(false);
  });

  it("honours reduced motion even after preloading", async () => {
    const { Finish, preloadFinish } = await import("./Finish");
    await preloadFinish();
    motion.matches = true;
    expect(render(<Finish />).container.querySelector("svg")).toBeInTheDocument();
    expect(play).not.toHaveBeenCalled();
  });

  it("releases the scene and falls back on context loss", async () => {
    const { Finish, preloadFinish } = await import("./Finish");
    await preloadFinish();
    const { container } = render(<Finish />);
    fireEvent(container.querySelector("canvas")!, new Event("webglcontextlost"));
    expect(container.querySelector("svg")).toBeInTheDocument();
    expect(container.querySelector("canvas")).toBeNull();
    expect(dispose).toHaveBeenCalledOnce();
    expect(disconnect).toHaveBeenCalledOnce();
  });

  it("replays the move in Strict Mode but redraws theme changes at rest", async () => {
    const { Finish, preloadFinish } = await import("./Finish");
    await preloadFinish();
    const view = render(<StrictMode><Finish /></StrictMode>);
    expect(play).toHaveBeenLastCalledWith(false);
    theme.matches = true;
    act(() => { theme.dispatchEvent(new Event("change")); });
    expect(play).toHaveBeenLastCalledWith(true);
    view.unmount();
    expect(dispose).toHaveBeenCalledTimes(play.mock.calls.length);
    expect(disconnect).toHaveBeenCalledTimes(play.mock.calls.length);
    expect(loseContext).toHaveBeenCalledTimes(play.mock.calls.length + 1);
  });
});
