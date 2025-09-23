package com.cob.twenty.common.response;

import lombok.Getter;

@Getter
public class ApiResponse<T> {

  private final boolean success;
  private final String message;
  private final T result;

  private ApiResponse(boolean success, String message, T result) {
    this.success = success;
    this.message = message;
    this.result = result;
  }

  public static <T> ApiResponse<T> success(String message, T data) {
    return new ApiResponse<>(true, message, data);
  }

  public static <T> ApiResponse<T> error(String message) {
    return new ApiResponse<>(false, message, null);
  }


}
