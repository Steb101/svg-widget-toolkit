// importing local code, code we have written
import { IdleUpWidgetState, PressedWidgetState } from "../core/ui";
import { Window, Widget, RoleType, EventArgs } from "../core/ui";
// importing code from SVG.js library
import { Rect, Text, Box } from "../core/ui";

class Checkbox extends Widget {
    private _box: Rect;          // visible checkbox square
    private _check: Text;        // the visible "✓" mark
    private _label: Text;        // label text on the right
    private _eventRect: Rect;    // transparent overlay capturing events
    private _input: string;
    private _fontSize: number;
    private _checked: boolean;

    private defaultText: string = "Checkbox";
    private defaultFontSize: number = 15;
    private defaultBoxSize: number = 22;

    // Theme colors (lavender / purple, consistent with Button)
    private uncheckedFill: string = "#FFFFFF";
    private uncheckedStroke: string = "#B7B1FF";
    private checkedFill: string = "#6C63FF";
    private checkedStroke: string = "#5A52E0";
    private hoverStroke: string = "#6C63FF";
    private pressedFill: string = "#4E47CC";
    private pressedStroke: string = "#3D38A6";
    private textColor: string = "#2A2A3D";
    private checkmarkColor: string = "#FFFFFF";
    private _onChangeCallback: { (e: EventArgs): void } | null = null;

    constructor(parent: Window) {
        super(parent);
        this.height = this.defaultBoxSize;
        this.width = this.defaultBoxSize;
        this._input = this.defaultText;
        this._fontSize = this.defaultFontSize;
        this._checked = false;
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

    set checked(value: boolean) {
        this._checked = value;
        this.update();
    }

    get checked(): boolean {
        return this._checked;
    }

    /**
     * Override the label text color (useful for dark mode).
     */
    set labelColor(color: string) {
        this.textColor = color;
        this.update();
    }

    /**
     * Register a callback that fires when the checked state changes.
     */
    onChange(callback: { (e: EventArgs): void }): void {
        this._onChangeCallback = callback;
    }

    /* --------------------- rendering --------------------- */

    render(): void {
        this._group = (this.parent as Window).window.group();
        this.outerSvg = this._group;

        this._box = this._group.rect(this.defaultBoxSize, this.defaultBoxSize)
            .fill(this.uncheckedFill)
            .stroke({ color: this.uncheckedStroke, width: 2 })
            .radius(5);

        // checkmark text - hidden until checked
        this._check = this._group.text("\u2713")
            .fill(this.checkmarkColor)
            .font({ family: "'Segoe UI', Arial, sans-serif", weight: '700', size: 16 })
            .opacity(0);

        // label text shown to the right of the box
        this._label = this._group.text(this._input)
            .fill(this.textColor)
            .font({ family: "'Segoe UI', Arial, sans-serif", size: this._fontSize });

        // transparent event-catching rect that spans box + label
        this._eventRect = this._group.rect(this.defaultBoxSize + 8 + this._label.bbox().width, this.defaultBoxSize)
            .opacity(0).attr('id', 0);

        this.positionElements();
        this.registerEvent(this._eventRect);
    }

    private positionElements(): void {
        // checkmark centered in box
        const boxBox = this._box.bbox();
        const checkBox = this._check.bbox();
        this._check.x(+this._box.x() + (boxBox.width / 2) - (checkBox.width / 2));
        this._check.y(+this._box.y() + (boxBox.height / 2) - (checkBox.height / 2));

        // label vertically centered next to box
        const labelBox = this._label.bbox();
        this._label.x(+this._box.x() + boxBox.width + 8);
        this._label.y(+this._box.y() + (boxBox.height / 2) - (labelBox.height / 2));

        // event rect covers everything
        if (this._eventRect != null) {
            this._eventRect.size(boxBox.width + 12 + labelBox.width, boxBox.height);
        }
    }

    override update(): void {
        if (this._label != null) {
            this._label.text(this._input);
            this._label.font('size', this._fontSize);
            this._label.fill(this.textColor);
        }
        if (this._box != null) {
            if (this._checked) {
                this._box.fill(this.checkedFill).stroke({ color: this.checkedStroke, width: 2 });
                this._check.opacity(1);
            } else {
                this._box.fill(this.uncheckedFill).stroke({ color: this.uncheckedStroke, width: 2 });
                this._check.opacity(0);
            }
        }
        if (this._box != null) this.positionElements();
        super.update();
    }

    /* --------------------- state machine --------------------- */

    idleupState(): void {
        if (this._box != null) {
            if (this._checked) {
                this._box.fill(this.checkedFill).stroke({ color: this.checkedStroke, width: 2 });
            } else {
                this._box.fill(this.uncheckedFill).stroke({ color: this.uncheckedStroke, width: 2 });
            }
        }
    }

    idledownState(): void { }

    hoverState(): void {
        if (this._box != null) {
            if (this._checked) {
                this._box.stroke({ color: this.checkedStroke, width: 2.5 });
            } else {
                this._box.stroke({ color: this.hoverStroke, width: 2.5 });
            }
        }
    }

    pressedState(): void {
        if (this._box != null) {
            this._box.fill(this.pressedFill).stroke({ color: this.pressedStroke, width: 2.5 });
            this._check.opacity(this._checked ? 0 : 1);
        }
    }

    pressReleaseState(): void {
        // Toggle the checked state on a complete press-release cycle
        if (this.previousState instanceof PressedWidgetState) {
            this._checked = !this._checked;
            this.update();
            this.raise(new EventArgs(this, null, this._checked));
            if (this._onChangeCallback != null) {
                this._onChangeCallback(new EventArgs(this, null, this._checked));
            }
        }
        // After release stay in hover visual
        if (this._box != null) {
            if (this._checked) {
                this._box.fill(this.checkedFill).stroke({ color: this.checkedStroke, width: 2.5 });
            } else {
                this._box.fill(this.uncheckedFill).stroke({ color: this.hoverStroke, width: 2.5 });
            }
        }
    }

    hoverPressedState(): void {
        if (this._box != null) {
            this._box.fill(this.pressedFill).stroke({ color: this.pressedStroke, width: 2.5 });
        }
    }

    pressedoutState(): void {
        if (this._box != null) {
            if (this._checked) {
                this._box.fill(this.checkedFill).stroke({ color: this.checkedStroke, width: 2 });
            } else {
                this._box.fill(this.uncheckedFill).stroke({ color: this.uncheckedStroke, width: 2 });
            }
        }
    }

    moveState(): void { }
    keyupState(keyEvent?: KeyboardEvent): void { }
}

export { Checkbox };
