package com.workflowbuilder.api.export;

public class UnsupportedFormatException extends RuntimeException {

    public UnsupportedFormatException(String format) {
        super("Unsupported export format: " + format);
    }
}
