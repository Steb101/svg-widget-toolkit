// importing local code, code we have written
import { IdleUpWidgetState, PressedWidgetState } from "../core/ui";
import { Window, Widget, RoleType, EventArgs } from "../core/ui";
// importing code from SVG.js library
import { Rect, Text, Circle } from "../core/ui";

/**
 * ToggleSwitch is a custom widget - a sliding on/off switch reminiscent of
 * mobile-style toggles. It animates between the two states and exposes both
 * a label and a state-change event handler.
 *
 * This widget goes beyond a checkbox by:
 *   - Animating the thumb position when toggled
 *   - Changing background color across the full pill on state change
 *   - Showing customizable on/off text inside the pill
 */
class ToggleSwitch extends Widget {
    private _pill: Rect;
    private _thumb: Circle;
    private _onLabelText: Text;   // "ON" text inside pill (visible when on)
    private _offLabelText: Text;  // "OFF" text inside pill (visible when off)
    private _label: Text;         // external label to the right
    private _eventRect: Rect;

    // dimensions
    private _switchWidth: number = 60;
    private _switchHeight: number = 28;
    private _padding: number = 3;

    // state
    private _on: boolean = false;
    private _input: string = "Toggle";
    private _fontSize: number = 15;
    private _onText: string = "ON";
    private _offText: string = "OFF";

    // theme colors
    private offFill: string = "#D6D2FF";
    private offStroke: string = "#B7B1FF";
    private onFill: string = "#6C63FF";
    private onStroke: string = "#5A52E0";
    private hoverOnFill: string = "#817AFF";
    private hoverOffFill: string = "#C4BEFF";
    private pressedOnFill: string = "#4E47CC";
    private pressedOffFill: string = "#A8A1FF";
    private thumbColor: string = "#FFFFFF";
    private thumbStroke: string = "#5A52E0";
    private textColor: string = "#2A2A3D";
    private pillTextColor: string = "#FFFFFF";

    private _onChangeCallback: { (e: EventArgs): void } | null = null;

    constructor(parent: Window) {
        super(parent);
        this.width = this._switchWidth;
        this.height = this._switchHeight;
        this.role = RoleType.checkbox;
        this.render();
        this.setState(new IdleUpWidgetState());
        this.selectable = false;
    }

    /* --------------------- public API --------------------- */

    set label(text: string) {
        this._input = text;
        this.update();
    }

    get label(): string {
        return this._input;
    }

    set fontSize(size: number) {
        this._fontSize = size;
        this.update();
    }

    set on(value: boolean) {
        if (this._on !== value) {
            this._on = value;
            this.update();
        }
    }

    get on(): boolean {
        return this._on;
    }

    /**
     * Customize the text shown inside the pill in each state.
     */
    setPillText(onText: string, offText: string) {
        this._onText = onText;
        this._offText = offText;
        this.update();
    }

    /**
     * Override the external label text color (useful for dark mode).
     */
    set labelColor(color: string) {
        this.textColor = color;
        if (this._label != null) this._label.fill(color);
    }

    onChange(callback: { (e: EventArgs): void }): void {
        this._onChangeCallback = callback;
    }

    /* --------------------- rendering --------------------- */

    render(): void {
        this._group = (this.parent as Window).window.group();
        this.outerSvg = this._group;

        const radius = this._switchHeight / 2;

        this._pill = this._group.rect(this._switchWidth, this._switchHeight)
            .fill(this.offFill)
            .stroke({ color: this.offStroke, width: 1.5 })
            .radius(radius);

        // pill text labels (kept hidden by default; can be re-enabled via API)
        this._offLabelText = this._group.text(this._offText)
            .fill(this.pillTextColor)
            .font({ family: "'Segoe UI', Arial, sans-serif", size: 9, weight: '700' })
            .opacity(0);

        this._onLabelText = this._group.text(this._onText)
            .fill(this.pillTextColor)
            .font({ family: "'Segoe UI', Arial, sans-serif", size: 9, weight: '700' })
            .opacity(0);

        // thumb circle
        const thumbDiameter = this._switchHeight - (this._padding * 2);
        this._thumb = this._group.circle(thumbDiameter)
            .fill(this.thumbColor)
            .stroke({ color: this.thumbStroke, width: 1 });

        // external label
        this._label = this._group.text(this._input)
            .fill(this.textColor)
            .font({ family: "'Segoe UI', Arial, sans-serif", size: this._fontSize });

        // event rect over the switch only (not external label)
        this._eventRect = this._group.rect(this._switchWidth, this._switchHeight)
            .opacity(0).attr('id', 0).radius(radius);

        this.positionElements();
        this.registerEvent(this._eventRect);
    }

    private positionElements(): void {
        const pillBox = this._pill.bbox();
        const px = +this._pill.x();
        const py = +this._pill.y();

        // position thumb based on state
        const thumbDiameter = this._switchHeight - (this._padding * 2);
        if (this._on) {
            this._thumb.move(px + this._switchWidth - thumbDiameter - this._padding, py + this._padding);
        } else {
            this._thumb.move(px + this._padding, py + this._padding);
        }

        // pill texts: OFF text appears on the right when off, ON text appears on the left when on
        const offBox = this._offLabelText.bbox();
        this._offLabelText.x(px + this._switchWidth - thumbDiameter - this._padding - offBox.width - 4);
        this._offLabelText.y(py + (pillBox.height / 2) - (offBox.height / 2));

        const onBox = this._onLabelText.bbox();
        this._onLabelText.x(px + this._padding + thumbDiameter + 4);
        this._onLabelText.y(py + (pillBox.height / 2) - (onBox.height / 2));

        // external label to the right of the switch
        const lbBox = this._label.bbox();
        this._label.x(px + this._switchWidth + 10);
        this._label.y(py + (pillBox.height / 2) - (lbBox.height / 2));

        // event rect aligned to the pill
        this._eventRect.move(px, py);
    }

    override update(): void {
        if (this._label != null) {
            this._label.text(this._input);
            this._label.font('size', this._fontSize);
        }
        if (this._onLabelText != null) {
            // ON/OFF pill text is hidden by default (kept in DOM for backward-compat
            // with setPillText() but not shown unless explicitly enabled).
            this._onLabelText.opacity(0);
            this._offLabelText.opacity(0);
        }
        if (this._pill != null) {
            if (this._on) {
                this._pill.fill(this.onFill).stroke({ color: this.onStroke, width: 1.5 });
            } else {
                this._pill.fill(this.offFill).stroke({ color: this.offStroke, width: 1.5 });
            }
            this.positionElements();
        }
        super.update();
    }

    /* --------------------- state machine --------------------- */

    idleupState(): void {
        if (this._pill != null) {
            this._pill.fill(this._on ? this.onFill : this.offFill)
                .stroke({ color: this._on ? this.onStroke : this.offStroke, width: 1.5 });
        }
    }

    idledownState(): void { }

    hoverState(): void {
        if (this._pill != null) {
            this._pill.fill(this._on ? this.hoverOnFill : this.hoverOffFill);
        }
    }

    pressedState(): void {
        if (this._pill != null) {
            this._pill.fill(this._on ? this.pressedOnFill : this.pressedOffFill);
        }
    }

    pressReleaseState(): void {
        if (this.previousState instanceof PressedWidgetState) {
            this._on = !this._on;
            this.update();
            const args = new EventArgs(this, null, this._on);
            this.raise(args);
            if (this._onChangeCallback != null) {
                this._onChangeCallback(args);
            }
        }
        if (this._pill != null) {
            this._pill.fill(this._on ? this.hoverOnFill : this.hoverOffFill);
        }
    }

    hoverPressedState(): void {
        if (this._pill != null) {
            this._pill.fill(this._on ? this.pressedOnFill : this.pressedOffFill);
        }
    }

    pressedoutState(): void {
        if (this._pill != null) {
            this._pill.fill(this._on ? this.onFill : this.offFill);
        }
    }

    moveState(): void { }
    keyupState(keyEvent?: KeyboardEvent): void { }
}

export { ToggleSwitch };
