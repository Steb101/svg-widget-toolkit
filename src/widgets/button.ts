// importing local code, code we have written
import {IdleUpWidgetState, PressedWidgetState } from "../core/ui";
import {Window, Widget, RoleType, EventArgs} from "../core/ui";
// importing code from SVG.js library
import {Rect, Text, Box} from "../core/ui";

class Button extends Widget{
    private _rect: Rect;
    private _text: Text;
    private _input: string;
    private _fontSize: number;
    private _text_y: number;
    private _text_x: number;
    private _eventRect: Rect;
    private defaultText: string= "Button";
    private defaultFontSize: number = 18;
    private defaultWidth: number = 120;
    private defaultHeight: number = 40;

    // Soft rounded palette
    private idleColor: string = "#6C63FF";
    private hoverColor: string = "#817AFF";
    private pressedColor: string = "#4E47CC";
    private idleStroke: string = "#5A52E0";
    private hoverStroke: string = "#6C63FF";
    private pressedStroke: string = "#3D38A6";
    private textColor: string = "#FFFFFF";

    private _onClickCallback: { (e: EventArgs): void } | null = null;

    constructor(parent:Window){
        super(parent);
        this.height = this.defaultHeight;
        this.width = this.defaultWidth;
        this._input = this.defaultText;
        this._fontSize = this.defaultFontSize;
        this.role = RoleType.button;
        this.render();
        this.setState(new IdleUpWidgetState());
        this.selectable = false;
    }

    set label(text: string) {
        this._input = text;
        this.update();
    }

    get label(): string {
        return this._input;
    }

    set size(dims: { width: number; height: number }) {
        this.width = dims.width;
        this.height = dims.height;
        if (this._rect != null) this._rect.size(this.width, this.height);
        if (this._eventRect != null) this._eventRect.size(this.width, this.height);
        this.update();
    }

    get size(): { width: number; height: number } {
        return { width: this.width, height: this.height };
    }

    set fontSize(size: number) {
        this._fontSize = size;
        this.update();
    }

    private positionText(){
        let box: Box = this._text.bbox();
        this._text_y = (+this._rect.y() + ((+this._rect.height() / 2)) - (box.height / 2));
        this._text_x = (+this._rect.x() + ((+this._rect.width() / 2)) - (box.width / 2));
        this._text.x(this._text_x);
        if (this._text_y > 0) this._text.y(this._text_y);
    }

    render(): void {
        this._group = (this.parent as Window).window.group();
        this._rect = this._group.rect(this.width, this.height)
            .fill(this.idleColor)
            .stroke({ color: this.idleStroke, width: 2 })
            .radius(8);
        this._text = this._group.text(this._input)
            .fill(this.textColor)
            .font({ family: "'Segoe UI', Arial, sans-serif", weight: '600' });
        this.outerSvg = this._group;
        this._eventRect = this._group.rect(this.width, this.height)
            .opacity(0).attr('id', 0).radius(8);
        this.registerEvent(this._eventRect);
    }

    override update(): void {
        if (this._text != null) {
            this._text.font('size', this._fontSize);
            this._text.text(this._input);
            this._text.fill(this.textColor);
            this.positionText();
        }
        if (this._rect != null)
            this._rect.fill(this.backcolor || this.idleColor);
        super.update();
    }

    onClick(callback: { (e: EventArgs): void }): void {
        this._onClickCallback = callback;
    }

    pressReleaseState(): void {
        if (this.previousState instanceof PressedWidgetState) {
            this.raise(new EventArgs(this));
            if (this._onClickCallback != null)
                this._onClickCallback(new EventArgs(this));
        }
        this._rect.fill(this.hoverColor).stroke({ color: this.hoverStroke, width: 2 });
    }

    idleupState(): void {
        this._rect.fill(this.idleColor).stroke({ color: this.idleStroke, width: 2 });
    }
    idledownState(): void {}

    hoverState(): void {
        this._rect.fill(this.hoverColor).stroke({ color: this.hoverStroke, width: 2.5 });
    }

    pressedState(): void {
        this._rect.fill(this.pressedColor).stroke({ color: this.pressedStroke, width: 3 });
    }

    hoverPressedState(): void {
        this._rect.fill(this.pressedColor).stroke({ color: this.pressedStroke, width: 3 });
    }
    pressedoutState(): void {
        this._rect.fill(this.idleColor).stroke({ color: this.idleStroke, width: 2 });
    }
    moveState(): void {}
    keyupState(keyEvent?: KeyboardEvent): void {}
}

export {Button}