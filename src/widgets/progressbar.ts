// importing local code, code we have written
import { IdleUpWidgetState } from "../core/ui";
import { Window, Widget, RoleType, EventArgs } from "../core/ui";
// importing code from SVG.js library
import { Rect, Text } from "../core/ui";

/**
 * ProgressBar represents progress on a 0-100 scale.
 * It exposes:
 *   - progressWidth : the visual width of the entire bar (px)
 *   - increment     : the default step size for incrementBy() with no args
 *   - value         : the current progress value (0-100, get/set)
 *   - incrementBy(n): advance progress by n (clamped to [0,100])
 *   - onIncrement   : fires whenever progress increases
 *   - onStateChange : fires when the progress bar changes state (idle/in-progress/complete)
 */
class ProgressBar extends Widget {
    private _track: Rect;
    private _fill: Rect;
    private _percentText: Text;

    private _progressWidth: number = 300;
    private _progressHeight: number = 22;
    private _value: number = 0;          // current progress 0-100
    private _increment: number = 10;     // default step

    // High-level state of the progress bar (separate from the widget's interaction state)
    private _progressState: string = "idle"; // "idle" | "in-progress" | "complete"

    // theme colors
    private trackFill: string = "#ECEAFF";
    private trackStroke: string = "#D6D2FF";
    private fillIdle: string = "#6C63FF";
    private fillComplete: string = "#4CAF7A";
    private textColor: string = "#2A2A3D";

    private _onIncrementCallback: { (e: EventArgs): void } | null = null;
    private _onStateChangeCallback: { (e: EventArgs): void } | null = null;

    constructor(parent: Window) {
        super(parent);
        this.width = this._progressWidth;
        this.height = this._progressHeight;
        this.role = RoleType.progressbar;
        this.render();
        this.setState(new IdleUpWidgetState());
        this.selectable = false;
    }

    /* --------------------- public API --------------------- */

    /**
     * Set the visual width of the progress bar.
     */
    set progressWidth(w: number) {
        this._progressWidth = w;
        this.width = w;
        if (this._track != null) this._track.width(w);
        this.update();
    }

    get progressWidth(): number {
        return this._progressWidth;
    }

    /**
     * Set the default increment step size.
     */
    set increment(value: number) {
        this._increment = value;
    }

    /**
     * Get the default increment step size.
     */
    get increment(): number {
        return this._increment;
    }

    /**
     * Get the current progress value (0-100).
     */
    get value(): number {
        return this._value;
    }

    /**
     * Set the progress value directly (clamped 0-100). Triggers state-change events
     * but is treated as a "set" rather than an "increment".
     */
    set value(v: number) {
        const clamped = Math.max(0, Math.min(100, v));
        this._value = clamped;
        this.evaluateProgressState();
        this.update();
    }

    /**
     * Override the percentage-text color (useful for dark mode).
     */
    set labelColor(color: string) {
        this.textColor = color;
        if (this._percentText != null) this._percentText.fill(color);
    }

    /**
     * Override the track (unfilled portion) colors (useful for dark mode).
     */
    setTrackColors(fill: string, stroke: string) {
        this.trackFill = fill;
        this.trackStroke = stroke;
        if (this._track != null) {
            this._track.fill(fill).stroke({ color: stroke, width: 1.5 });
        }
    }

    /**
     * Increment progress by the given amount (clamped so result stays in [0,100]).
     * Defaults to the configured increment step. Fires onIncrement event.
     */
    incrementBy(amount?: number): void {
        const delta = (typeof amount === "number") ? amount : this._increment;
        const oldValue = this._value;
        this._value = Math.max(0, Math.min(100, this._value + delta));
        if (this._value !== oldValue) {
            const args = new EventArgs(this, null, { value: this._value, delta: this._value - oldValue });
            this.raise(args);
            if (this._onIncrementCallback != null) {
                this._onIncrementCallback(args);
            }
            this.evaluateProgressState();
            this.update();
        }
    }

    /**
     * Reset the progress bar to 0.
     */
    reset(): void {
        const wasNonZero = this._value !== 0;
        this._value = 0;
        if (wasNonZero) {
            this.evaluateProgressState();
            this.update();
        }
    }

    onIncrement(callback: { (e: EventArgs): void }): void {
        this._onIncrementCallback = callback;
    }

    /**
     * Fires whenever the high-level state changes between idle / in-progress / complete.
     * EventArgs.itemRef contains the new state string.
     */
    onStateChange(callback: { (e: EventArgs): void }): void {
        this._onStateChangeCallback = callback;
    }

    /* --------------------- rendering --------------------- */

    render(): void {
        this._group = (this.parent as Window).window.group();
        this.outerSvg = this._group;

        this._track = this._group.rect(this._progressWidth, this._progressHeight)
            .fill(this.trackFill)
            .stroke({ color: this.trackStroke, width: 1.5 })
            .radius(this._progressHeight / 2);

        this._fill = this._group.rect(0, this._progressHeight)
            .fill(this.fillIdle)
            .radius(this._progressHeight / 2);

        this._percentText = this._group.text("0%")
            .fill(this.textColor)
            .font({ family: "'Segoe UI', Arial, sans-serif", size: 12, weight: '600' });

        this.positionElements();
        this.registerEvent(this._track);
    }

    private positionElements(): void {
        const trackBox = this._track.bbox();
        const txtBox = this._percentText.bbox();
        // place percent text to the right of the bar
        this._percentText.x(+this._track.x() + trackBox.width + 10);
        this._percentText.y(+this._track.y() + (trackBox.height / 2) - (txtBox.height / 2));
    }

    private evaluateProgressState(): void {
        let newState: string;
        if (this._value <= 0) newState = "idle";
        else if (this._value >= 100) newState = "complete";
        else newState = "in-progress";
        if (newState !== this._progressState) {
            this._progressState = newState;
            const args = new EventArgs(this, null, newState);
            if (this._onStateChangeCallback != null) {
                this._onStateChangeCallback(args);
            }
        }
    }

    override update(): void {
        if (this._fill != null) {
            const fillW = (this._value / 100) * this._progressWidth;
            this._fill.width(fillW);
            // change color when complete
            if (this._value >= 100) {
                this._fill.fill(this.fillComplete);
            } else {
                this._fill.fill(this.fillIdle);
            }
        }
        if (this._percentText != null) {
            this._percentText.text(Math.round(this._value) + "%");
        }
        if (this._track != null) this.positionElements();
        super.update();
    }

    /* --------------------- state machine --------------------- */

    idleupState(): void { }
    idledownState(): void { }
    pressedState(): void { }
    pressReleaseState(): void { }
    hoverState(): void { }
    hoverPressedState(): void { }
    pressedoutState(): void { }
    moveState(): void { }
    keyupState(keyEvent?: KeyboardEvent): void { }
}

export { ProgressBar };
